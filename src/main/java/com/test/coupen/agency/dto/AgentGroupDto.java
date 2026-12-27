package com.test.coupen.agency.dto;

import com.test.coupen.agency.model.AgentGroupEntity;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.Set;
import java.util.TreeSet;

/** @param id null when creating one */
public record AgentGroupDto(Long id, @NotBlank(message = "is needed") @Size(max = 80) String name, @NotNull Set<@NotNull Long> agentIds) {

    public static AgentGroupDto from(AgentGroupEntity group) {
        return new AgentGroupDto(group.getId(), group.getName(), new TreeSet<>(group.getAgentIds()));
    }
}
