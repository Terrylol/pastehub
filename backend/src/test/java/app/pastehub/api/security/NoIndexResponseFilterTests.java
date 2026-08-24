package app.pastehub.api.security;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class NoIndexResponseFilterTests {

    private static final String DIRECTIVE = "noindex, nofollow, nosnippet";

    @Autowired
    private MockMvc mockMvc;

    @ParameterizedTest
    @ValueSource(strings = {"/api/v1/status", "/t/example", "/created/example", "/expired"})
    void preventsSensitiveRoutesFromBeingIndexed(String path) throws Exception {
        mockMvc.perform(get(path))
                .andExpect(header().string("X-Robots-Tag", DIRECTIVE));
    }
}
