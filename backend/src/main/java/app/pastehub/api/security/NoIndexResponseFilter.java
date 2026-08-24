package app.pastehub.api.security;

import java.io.IOException;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
class NoIndexResponseFilter extends OncePerRequestFilter {

    private static final String DIRECTIVE = "noindex, nofollow, nosnippet";

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        return !(path.startsWith("/api/") || path.startsWith("/t/") || path.startsWith("/created/") || path.equals("/expired"));
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        response.setHeader("X-Robots-Tag", DIRECTIVE);
        filterChain.doFilter(request, response);
    }
}
