package com.test.coupen.resources;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.test.coupen.GlobalExceptionHandler;
import com.test.coupen.service.giftvoucher.GiftVoucherBalanceService;
import com.test.coupen.service.giftvoucher.GiftVoucherEntry;
import com.test.coupen.service.giftvoucher.GiftVoucherExcelParser;
import com.test.coupen.service.giftvoucher.GiftVoucherExcelWriter;
import com.test.coupen.service.giftvoucher.WoohooConfiguration;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(controllers = GiftVoucherBalanceController.class)
@Import({GlobalExceptionHandler.class, GiftVoucherExcelWriter.class, WoohooConfiguration.class})
class GiftVoucherBalanceControllerTest {

    @Autowired MockMvc mvc;
    @MockBean GiftVoucherBalanceService service;
    @MockBean GiftVoucherExcelParser parser;

    @Test
    void start_validFile_returns202WithJobId() throws Exception {
        when(parser.parse(any())).thenReturn(List.of(new GiftVoucherEntry(2, "1000000000000123", "123456", null)));
        when(service.submit(any())).thenReturn("job-1");
        mvc.perform(multipart("/api/gift-vouchers/balance/jobs")
                        .file(new MockMultipartFile("file", "v.xlsx", "application/octet-stream", new byte[] {1})))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.jobId").value("job-1"));
    }

    @Test
    void start_wrongExtension_returns400() throws Exception {
        mvc.perform(multipart("/api/gift-vouchers/balance/jobs")
                        .file(new MockMultipartFile("file", "v.csv", "text/csv", new byte[] {1})))
                .andExpect(status().isBadRequest());
    }

    @Test
    void status_unknownJob_returns404() throws Exception {
        when(service.find("x")).thenReturn(Optional.empty());
        mvc.perform(get("/api/gift-vouchers/balance/jobs/x")).andExpect(status().isNotFound());
    }

    @Test
    void template_returnsXlsx() throws Exception {
        mvc.perform(get("/api/gift-vouchers/balance/template")).andExpect(status().isOk());
    }
}
