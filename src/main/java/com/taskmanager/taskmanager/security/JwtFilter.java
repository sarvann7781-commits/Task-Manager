package com.taskmanager.taskmanager.security;

import jakarta.servlet.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;

public class JwtFilter implements Filter {

    private static final String SWAGGER_UI_PREFIX = "/swagger-ui";
    private static final String API_DOCS_PREFIX = "/v3/api-docs";
    private static final String[] PUBLIC_PATHS = {
            "/",
            "/index.html",
            "/styles.css",
            "/app.js",
            "/auth/login",
            "/users/register",
            "/favicon.ico"
    };

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {

        HttpServletRequest req = (HttpServletRequest) request;
        String authHeader = req.getHeader("Authorization");

        // Allow login API without token
        String path = req.getRequestURI();

        if (isPublicPath(path)
                || path.startsWith(SWAGGER_UI_PREFIX)
                || path.startsWith(API_DOCS_PREFIX)) {
            chain.doFilter(request, response);
            return;
        }

        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            ((HttpServletResponse) response).setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            return;
        }

        String token = authHeader.substring(7);

        try {
            JwtUtil.extractUsername(token); // validate token
        } catch (Exception e) {
            ((HttpServletResponse) response).setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            return;
        }

        chain.doFilter(request, response);
    }

    private boolean isPublicPath(String path) {
        for (String publicPath : PUBLIC_PATHS) {
            if (publicPath.equals(path)) {
                return true;
            }
        }
        return false;
    }
}
