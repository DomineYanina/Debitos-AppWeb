package com.debitos.backend.config;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import static org.junit.jupiter.api.Assertions.*;

class SecurityConfigTest {

    @Test
    @DisplayName("UserDetailsService lanza UsernameNotFoundException")
    void testUserDetailsService() {
        SecurityConfig config = new SecurityConfig();
        UserDetailsService service = config.userDetailsService();
        assertNotNull(service);
        assertThrows(UsernameNotFoundException.class, () -> service.loadUserByUsername("admin"));
    }

    @Test
    @DisplayName("CorsConfigurationSource genera orígenes combinados con propiedad e incluye dominio productivo")
    void testCorsConfigurationSource() {
        SecurityConfig config = new SecurityConfig();
        ReflectionTestUtils.setField(config, "allowedOriginsFromProperty", "http://extra-domain.com, http://localhost:4200");

        CorsConfigurationSource source = config.corsConfigurationSource();
        assertNotNull(source);
        assertTrue(source instanceof UrlBasedCorsConfigurationSource);

        MockHttpServletRequest req = new MockHttpServletRequest("GET", "/api/test/ping");
        CorsConfiguration cors = source.getCorsConfiguration(req);
        assertNotNull(cors);
        assertNotNull(cors.getAllowedOriginPatterns());
        assertTrue(cors.getAllowedOriginPatterns().contains("http://debitos-auditoria.cmm.com.ar"));
        assertTrue(cors.getAllowedOriginPatterns().contains("http://extra-domain.com"));
    }

    @Test
    @DisplayName("WebMvcConfigurer configura registros CORS y cabeceras no-cache para index.html y rutas SPA")
    void testWebMvcConfigurer() throws Exception {
        SecurityConfig config = new SecurityConfig();
        ReflectionTestUtils.setField(config, "allowedOriginsFromProperty", "http://extra-domain.com");

        WebMvcConfigurer configurer = config.webMvcCorsConfigurer();
        assertNotNull(configurer);

        CorsRegistry registry = new CorsRegistry();
        configurer.addCorsMappings(registry);
        assertNotNull(registry);

        InterceptorRegistry interceptorRegistry = new InterceptorRegistry();
        configurer.addInterceptors(interceptorRegistry);
        Object interceptorsObj = ReflectionTestUtils.getField(interceptorRegistry, "registrations");
        assertNotNull(interceptorsObj);

        @SuppressWarnings("unchecked")
        var registrations = (java.util.List<Object>) interceptorsObj;
        assertFalse(registrations.isEmpty());
        HandlerInterceptor interceptor = (HandlerInterceptor) ReflectionTestUtils.getField(registrations.get(0), "interceptor");
        assertNotNull(interceptor);

        MockHttpServletResponse indexResp = new MockHttpServletResponse();
        interceptor.preHandle(new MockHttpServletRequest("GET", "/index.html"), indexResp, new Object());
        assertEquals("no-cache, no-store, must-revalidate", indexResp.getHeader("Cache-Control"));

        MockHttpServletResponse apiResp = new MockHttpServletResponse();
        interceptor.preHandle(new MockHttpServletRequest("GET", "/api/auth/login"), apiResp, new Object());
        assertNull(apiResp.getHeader("Cache-Control"));
    }
}
