package com.test.coupen.ai.tool;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Widens numeric and boolean types in a generated tool schema so a quoted value also validates.
 *
 * <p>Groq validates the model's tool call against the declared JSON schema <em>on its side</em>
 * and fails the whole request with HTTP 400 before Spring AI is reached:</p>
 *
 * <pre>
 * tool call validation failed: parameters for tool searchFlights did not match schema:
 *   `/adults`: expected integer, but got string
 * failed_generation: {"adults": "5", "children": "2"}
 * </pre>
 *
 * <p>{@code llama-3.3-70b-versatile} routinely emits {@code "5"} where the schema says
 * {@code integer}. Because the rejection happens upstream, no amount of lenient parsing in Java
 * can recover it — the schema itself has to admit both forms. So {@code "type": "integer"}
 * becomes {@code "type": ["integer", "string"]}, which is valid JSON Schema and which Groq's
 * validator accepts. Jackson then coerces {@code "5"} to {@code 5} when binding the arguments to
 * the Java method, so tool code still sees a real {@code Integer} and nothing downstream changes.</p>
 *
 * <p>This widens what the transport accepts, not what the application accepts: every numeric
 * bound — passenger limits, flight ids, positions — is still enforced in the tools and the
 * booking service.</p>
 */
public final class LenientNumericSchema {

    /** Scalar types a model is liable to quote. */
    private static final Set<String> WIDENED = Set.of("integer", "number", "boolean");

    private static final String STRING = "string";

    private LenientNumericSchema() {
    }

    /**
     * @param schemaJson a JSON Schema document
     * @return the same schema with quotable scalar types also accepting {@code string};
     * the input is returned unchanged if it cannot be parsed
     */
    public static String widen(String schemaJson, ObjectMapper objectMapper) {
        if (schemaJson == null || schemaJson.isBlank()) {
            return schemaJson;
        }
        try {
            JsonNode root = objectMapper.readTree(schemaJson);
            widenNode(root);
            return objectMapper.writeValueAsString(root);
        } catch (Exception ex) {
            // A schema we cannot rewrite is still a valid schema — better to ship it as-is than
            // to fail tool registration at startup.
            return schemaJson;
        }
    }

    private static void widenNode(JsonNode node) {
        if (node instanceof ObjectNode object) {
            widenTypeOf(object);
            List<JsonNode> children = new ArrayList<>();
            for (Map.Entry<String, JsonNode> field : object.properties()) {
                children.add(field.getValue());
            }
            children.forEach(LenientNumericSchema::widenNode);

        } else if (node != null && node.isArray()) {
            node.forEach(LenientNumericSchema::widenNode);
        }
    }

    private static void widenTypeOf(ObjectNode object) {
        JsonNode type = object.get("type");
        if (type == null || !type.isTextual()) {
            return;
        }
        String declared = type.asText();
        if (!WIDENED.contains(declared)) {
            return;
        }
        ArrayNode widened = object.putArray("type");
        widened.add(declared);
        widened.add(STRING);
    }
}
