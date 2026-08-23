package app.pastehub.api.web;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class SpaController {

    @GetMapping({"/created/{id}", "/t/{id}", "/expired"})
    String index() {
        return "forward:/index.html";
    }
}
