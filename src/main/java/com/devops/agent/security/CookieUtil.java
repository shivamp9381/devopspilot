//package com.devops.agent.security;
//
//import com.devops.agent.config.CookieProperties;
//import jakarta.servlet.http.Cookie;
//import jakarta.servlet.http.HttpServletRequest;
//import jakarta.servlet.http.HttpServletResponse;
//import org.springframework.beans.factory.annotation.Value;
//import org.springframework.http.HttpHeaders;
//import org.springframework.http.ResponseCookie;
//import org.springframework.stereotype.Component;
//
////@Component
////public class CookieUtil {
////
////    @Value("${app.jwt.cookie-name}")
////    private String cookieName;
////
////    @Value("${app.jwt.cookie-secure}")
////    private boolean secure;
////
////    public void setAuthCookie(HttpServletResponse response, String token, long maxAgeSeconds) {
////        Cookie cookie = new Cookie(cookieName, token);
////        cookie.setHttpOnly(true);
////        cookie.setSecure(secure);            // true in production (HTTPS)
////        cookie.setPath("/");
////        cookie.setMaxAge((int) maxAgeSeconds);
////        cookie.setAttribute("SameSite", "Lax");
////        response.addCookie(cookie);
////    }
////
////    public void clearAuthCookie(HttpServletResponse response) {
////        Cookie cookie = new Cookie(cookieName, "");
////        cookie.setHttpOnly(true);
////        cookie.setSecure(secure);
////        cookie.setPath("/");
////        cookie.setMaxAge(0);
////        cookie.setAttribute("SameSite", "Lax");
////        response.addCookie(cookie);
////    }
////
////    public String readAuthCookie(HttpServletRequest request) {
////        if (request.getCookies() == null) return null;
////        for (Cookie c : request.getCookies()) {
////            if (cookieName.equals(c.getName())) {
////                return c.getValue();
////            }
////        }
////        return null;
////    }
////
////    public String getCookieName() {
////        return cookieName;
////    }
////}
//
//
//
//@Component
//public class CookieUtil {
//
//    private final CookieProperties cookieProps;
//
//    public CookieUtil(CookieProperties cookieProps) {
//        this.cookieProps = cookieProps;
//    }
//
//    public void setAuthCookie(HttpServletResponse response, String token, int maxAgeSeconds) {
//        ResponseCookie cookie = ResponseCookie.from("auth_token", token)
//                .httpOnly(true)
//                .secure(cookieProps.isSecure())
//                .path("/")
//                .maxAge(maxAgeSeconds)
//                .sameSite(cookieProps.getSameSite())
//                .domain(cookieProps.getDomain().isBlank() ? null : cookieProps.getDomain())
//                .build();
//        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
//    }
//
//    public void clearAuthCookie(HttpServletResponse response) {
//        ResponseCookie cookie = ResponseCookie.from("auth_token", "")
//                .httpOnly(true)
//                .secure(cookieProps.isSecure())
//                .path("/")
//                .maxAge(0)
//                .sameSite(cookieProps.getSameSite())
//                .build();
//        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
//    }
//}
//



package com.devops.agent.security;

import com.devops.agent.config.CookieProperties;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

@Component
public class CookieUtil {

    private final CookieProperties cookieProps;

    public CookieUtil(CookieProperties cookieProps) {
        this.cookieProps = cookieProps;
    }

    public void setAuthCookie(HttpServletResponse response, String token, int maxAgeSeconds) {
        ResponseCookie cookie = ResponseCookie.from("auth_token", token)
                .httpOnly(true)
                .secure(cookieProps.isSecure())
                .path("/")
                .maxAge(maxAgeSeconds)
                .sameSite(cookieProps.getSameSite())
                .domain(cookieProps.getDomain().isBlank() ? null : cookieProps.getDomain())
                .build();

        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    public void clearAuthCookie(HttpServletResponse response) {
        ResponseCookie cookie = ResponseCookie.from("auth_token", "")
                .httpOnly(true)
                .secure(cookieProps.isSecure())
                .path("/")
                .maxAge(0)
                .sameSite(cookieProps.getSameSite())
                .build();

        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    public String readAuthCookie(HttpServletRequest request) {
        if (request.getCookies() == null) {
            return null;
        }

        for (Cookie cookie : request.getCookies()) {
            if ("auth_token".equals(cookie.getName())) {
                return cookie.getValue();
            }
        }

        return null;
    }
}