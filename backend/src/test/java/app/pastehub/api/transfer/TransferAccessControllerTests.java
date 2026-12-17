package app.pastehub.api.transfer;

import static org.hamcrest.Matchers.matchesPattern;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.ByteArrayInputStream;
import java.net.URL;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import software.amazon.awssdk.core.ResponseInputStream;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectResponse;
import software.amazon.awssdk.services.s3.model.HeadObjectRequest;
import software.amazon.awssdk.services.s3.model.HeadObjectResponse;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;
import software.amazon.awssdk.services.s3.presigner.model.PresignedGetObjectRequest;
import software.amazon.awssdk.services.s3.presigner.model.PresignedPutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.model.PutObjectPresignRequest;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
class TransferAccessControllerTests {

    private static final byte[] PNG_BYTES = new byte[] { (byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x01, 0x02, 0x03 };

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @MockitoBean
    private S3Client s3;

    @MockitoBean
    private S3Presigner presigner;

    @BeforeEach
    void clearTransfers() throws Exception {
        jdbcTemplate.update("DELETE FROM transfers");
        jdbcTemplate.update("DELETE FROM image_transfers");
        PresignedPutObjectRequest put = mock(PresignedPutObjectRequest.class);
        when(put.url()).thenReturn(new URL("http://localhost:8333/pastehub/test-upload"));
        when(presigner.presignPutObject(any(PutObjectPresignRequest.class))).thenReturn(put);
        PresignedGetObjectRequest get = mock(PresignedGetObjectRequest.class);
        when(get.url()).thenReturn(new URL("http://localhost:8333/pastehub/test-read"));
        when(presigner.presignGetObject(any(GetObjectPresignRequest.class))).thenReturn(get);
    }

    @Test
    void servesOnceTextTransferOnlyThroughOpenAndRefusesSecondRedemption() throws Exception {
        JsonNode created = create("一次性密文", true);
        String id = created.get("id").asText();
        String token = created.get("deleteToken").asText();

        mockMvc.perform(get("/api/v1/transfers/{id}/meta", id))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store, private"))
                .andExpect(jsonPath("$.once").value(true))
                .andExpect(jsonPath("$.kind").value("text"))
                .andExpect(jsonPath("$.expiresAt").isNotEmpty());

        mockMvc.perform(get("/api/v1/transfers/{id}", id))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("TRANSFER_UNAVAILABLE"));

        mockMvc.perform(get("/api/v1/transfers/{id}/meta", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.once").value(true));

        mockMvc.perform(post("/api/v1/transfers/{id}/open", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").value("一次性密文"))
                .andExpect(jsonPath("$.expiresAt").isNotEmpty());

        mockMvc.perform(post("/api/v1/transfers/{id}/open", id))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("TRANSFER_UNAVAILABLE"));

        mockMvc.perform(get("/api/v1/transfers/{id}", id))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("TRANSFER_UNAVAILABLE"));

        mockMvc.perform(get("/api/v1/transfers/{id}/status", id).header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.opened").value(true));
    }

    @Test
    void keepsRepeatableTextTransferReadableThroughLegacyGetAndOpen() throws Exception {
        JsonNode created = create("可重复读取", false);
        String id = created.get("id").asText();
        String token = created.get("deleteToken").asText();

        mockMvc.perform(get("/api/v1/transfers/{id}/meta", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.once").value(false))
                .andExpect(jsonPath("$.kind").value("text"));

        mockMvc.perform(post("/api/v1/transfers/{id}/open", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").value("可重复读取"));

        mockMvc.perform(post("/api/v1/transfers/{id}/open", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").value("可重复读取"));

        mockMvc.perform(get("/api/v1/transfers/{id}", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").value("可重复读取"));

        mockMvc.perform(get("/api/v1/transfers/{id}/status", id).header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.opened").value(true));
    }

    @Test
    void defaultsOnceToFalseWhenTheFlagIsOmitted() throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/transfers/text")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":\"未标记一次性\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.once").value(false))
                .andReturn();
        String id = objectMapper.readTree(result.getResponse().getContentAsString()).get("id").asText();
        mockMvc.perform(get("/api/v1/transfers/{id}/meta", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.once").value(false));
    }

    @Test
    void refusesStatusWithoutTheCreatorDeleteToken() throws Exception {
        JsonNode created = create("需要令牌", true);
        String id = created.get("id").asText();

        mockMvc.perform(get("/api/v1/transfers/{id}/status", id))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("DELETE_TOKEN_INVALID"));
        mockMvc.perform(get("/api/v1/transfers/{id}/status", id).header("Authorization", "Bearer wrong-token"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("DELETE_TOKEN_INVALID"));
        mockMvc.perform(get("/api/v1/transfers/{id}/status", id).header("Authorization", "Bearer " + created.get("deleteToken").asText()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.opened").value(false));
    }

    @Test
    void opensOnceImageAsRawBytesWithItsContentType() throws Exception {
        JsonNode pending = initImage(true);
        when(s3.headObject(any(HeadObjectRequest.class))).thenReturn(HeadObjectResponse.builder()
                .contentLength((long) PNG_BYTES.length).contentType("image/png").build());
        JsonNode created = complete(pending);
        String id = created.get("id").asText();
        String token = created.get("deleteToken").asText();
        when(s3.getObject(any(GetObjectRequest.class))).thenAnswer(invocation -> new ResponseInputStream<>(
                GetObjectResponse.builder().contentLength((long) PNG_BYTES.length).build(),
                new ByteArrayInputStream(PNG_BYTES)));

        mockMvc.perform(get("/api/v1/transfers/image/{id}", id))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("TRANSFER_UNAVAILABLE"));

        mockMvc.perform(get("/api/v1/transfers/{id}/meta", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.once").value(true))
                .andExpect(jsonPath("$.kind").value("image"))
                .andExpect(jsonPath("$.expiresAt").isNotEmpty());

        mockMvc.perform(post("/api/v1/transfers/{id}/open", id))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG))
                .andExpect(content().bytes(PNG_BYTES));

        mockMvc.perform(post("/api/v1/transfers/{id}/open", id))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("TRANSFER_UNAVAILABLE"));

        mockMvc.perform(get("/api/v1/transfers/{id}/status", id).header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.opened").value(true));

        mockMvc.perform(delete("/api/v1/transfers/image/{id}", id).header("Authorization", "Bearer " + token))
                .andExpect(status().isNoContent());
        verify(s3).deleteObject(any(DeleteObjectRequest.class));
    }

    @Test
    void keepsRepeatableImageReachableThroughLegacyGetAndOpen() throws Exception {
        JsonNode pending = initImage(false);
        when(s3.headObject(any(HeadObjectRequest.class))).thenReturn(HeadObjectResponse.builder()
                .contentLength((long) PNG_BYTES.length).contentType("image/png").build());
        JsonNode created = complete(pending);
        String id = created.get("id").asText();
        when(s3.getObject(any(GetObjectRequest.class))).thenAnswer(invocation -> new ResponseInputStream<>(
                GetObjectResponse.builder().contentLength((long) PNG_BYTES.length).build(),
                new ByteArrayInputStream(PNG_BYTES)));

        mockMvc.perform(get("/api/v1/transfers/image/{id}", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mimeType").value("image/png"));
        mockMvc.perform(get("/api/v1/transfers/{id}/meta", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.once").value(false))
                .andExpect(jsonPath("$.kind").value("image"));
        mockMvc.perform(post("/api/v1/transfers/{id}/open", id))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG))
                .andExpect(content().bytes(PNG_BYTES));
        mockMvc.perform(post("/api/v1/transfers/{id}/open", id))
                .andExpect(status().isOk())
                .andExpect(content().bytes(PNG_BYTES));
    }

    @Test
    void redeemsOnceTransferForExactlyOneConcurrentCaller() throws Exception {
        JsonNode created = create("并发密文", true);
        String id = created.get("id").asText();
        int callers = 8;
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService pool = Executors.newFixedThreadPool(callers);
        List<Future<Integer>> results = new ArrayList<>();
        for (int index = 0; index < callers; index++) {
            results.add(pool.submit(() -> {
                start.await();
                return mockMvc.perform(post("/api/v1/transfers/{id}/open", id))
                        .andReturn().getResponse().getStatus();
            }));
        }
        start.countDown();
        List<Integer> statuses = new ArrayList<>();
        for (Future<Integer> result : results) statuses.add(result.get(60, TimeUnit.SECONDS));
        pool.shutdownNow();

        assertEquals(1, statuses.stream().filter(status -> status == 200).count(), "exactly one caller may redeem: " + statuses);
        assertEquals(callers - 1, statuses.stream().filter(status -> status == 404).count(), "others must see the transfer as unavailable: " + statuses);
    }

    @Test
    void deletesOnceTransferWithTheCreatorToken() throws Exception {
        JsonNode created = create("删除测试", true);
        String id = created.get("id").asText();
        String token = created.get("deleteToken").asText();

        mockMvc.perform(delete("/api/v1/transfers/{id}", id).header("Authorization", "Bearer " + token))
                .andExpect(status().isNoContent());
        mockMvc.perform(delete("/api/v1/transfers/{id}", id).header("Authorization", "Bearer " + token))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/v1/transfers/{id}", id))
                .andExpect(status().isNotFound());
        mockMvc.perform(post("/api/v1/transfers/{id}/open", id))
                .andExpect(status().isNotFound());
    }

    private JsonNode create(String content, boolean once) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/transfers/text")
                        .header("Origin", "http://localhost:5173")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateRequest(content, once))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(matchesPattern("[0-9a-f-]{36}")))
                .andExpect(jsonPath("$.code").value(matchesPattern("[A-Z2-9]{6}")))
                .andExpect(jsonPath("$.deleteToken").isNotEmpty())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }

    private JsonNode initImage(boolean once) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/transfers/image/init")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new InitRequest("image/png", PNG_BYTES.length, once))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.uploadToken").isNotEmpty())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }

    private JsonNode complete(JsonNode pending) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/transfers/image/complete")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CompleteRequest(
                                pending.get("id").asText(), pending.get("uploadToken").asText()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.deleteToken").isNotEmpty())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }

    private record CreateRequest(String content, boolean once) { }
    private record InitRequest(String mimeType, int sizeBytes, boolean once) { }
    private record CompleteRequest(String id, String uploadToken) { }
}
