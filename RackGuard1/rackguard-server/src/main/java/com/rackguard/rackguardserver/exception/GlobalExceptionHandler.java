package com.rackguard.rackguardserver.exception;

import com.rackguard.rackguardserver.demo.DemoModels;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.MessageSource;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.dao.DataAccessException;
import org.springframework.http.*;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@RestControllerAdvice
public class GlobalExceptionHandler {
    public record ApiError(String code, String message, OffsetDateTime timestamp) {}

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);
    private final MessageSource messages;

    public GlobalExceptionHandler(MessageSource messages) { this.messages = messages; }

    private static boolean isDemo(HttpServletRequest req) {
        return req != null && req.getRequestURI() != null && req.getRequestURI().startsWith("/api/demo/");
    }

    private ResponseEntity<ApiError> build(HttpStatusCode status, String code, Object... args) {
        String msg = messages.getMessage(code, args, code, LocaleContextHolder.getLocale());
        return ResponseEntity.status(status).contentType(MediaType.APPLICATION_JSON)
                .body(new ApiError(code, msg, OffsetDateTime.now()));
    }

    private ResponseEntity<DemoModels.ErrorResponse> buildDemo(HttpStatusCode status, int code, String source,
                                                               String message, List<String> allMessages) {
        return ResponseEntity.status(status).contentType(MediaType.APPLICATION_JSON)
                .body(new DemoModels.ErrorResponse(false, code, source, message, allMessages, OffsetDateTime.now()));
    }

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<?> api(ApiException e, HttpServletRequest req) {
        if (isDemo(req)) {
            String msg = messages.getMessage(e.code(), e.args(), e.code(), LocaleContextHolder.getLocale());
            return buildDemo(e.status(), e.status().value(), "api", msg, List.of(msg));
        }
        return build(e.status(), e.code(), e.args());
    }

    @ExceptionHandler(DataAccessException.class)
    public ResponseEntity<?> db(DataAccessException e, HttpServletRequest req) {
        if (isDemo(req)) {
            return handleDemoDbException(e);
        }
        for (Throwable t = e; t != null; t = t.getCause()) {
            if (t instanceof SQLException first) {
                for (SQLException s = first; s != null; s = s.getNextException()) {
                    switch (s.getErrorCode()) {
                        case 50000 -> { return build(HttpStatus.CONFLICT, "error.dbRule", s.getMessage()); }
                        case 547 -> { return build(HttpStatus.CONFLICT, "error.dbConstraint"); }
                        case 2601, 2627 -> { return build(HttpStatus.CONFLICT, "error.dbDuplicate"); }
                        default -> { }
                    }
                }
            }
        }
        log.error("Database error: {}", e.getClass().getSimpleName());
        return build(HttpStatus.INTERNAL_SERVER_ERROR, "error.internal");
    }

    private ResponseEntity<DemoModels.ErrorResponse> handleDemoDbException(DataAccessException e) {
        List<SQLException> sqlErrors = new ArrayList<>();
        Set<String> allMessages = new LinkedHashSet<>();
        boolean hasTriggerRollback = false;

        for (Throwable t = e; t != null; t = t.getCause()) {
            if (t instanceof SQLException first) {
                for (SQLException s = first; s != null; s = s.getNextException()) {
                    sqlErrors.add(s);
                    if (s.getErrorCode() == 3609) {
                        hasTriggerRollback = true;
                    }
                    if (s.getMessage() != null && !s.getMessage().isBlank()) {
                        allMessages.add(s.getMessage());
                    }
                }
            }
        }

        SQLException primary = sqlErrors.stream()
                .filter(s -> s.getErrorCode() >= 50000)
                .findFirst()
                .or(() -> sqlErrors.stream().filter(s -> s.getErrorCode() != 3609 && s.getErrorCode() != 0).findFirst())
                .or(() -> sqlErrors.stream().findFirst())
                .orElse(null);

        if (primary != null) {
            int code = primary.getErrorCode();
            String source = (code == 50000 || hasTriggerRollback) ? "trigger" : (code > 50000 ? "procedure" : "db");
            String msg = primary.getMessage() != null && !primary.getMessage().isBlank()
                    ? primary.getMessage()
                    : "Помилка бази даних (код " + code + ")";
            return buildDemo(HttpStatus.CONFLICT, code, source, msg, List.copyOf(allMessages));
        }

        log.error("Demo database error: {}", e.getClass().getSimpleName());
        return buildDemo(HttpStatus.CONFLICT, 0, "db", "Помилка звернення до бази даних", List.of());
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<?> any(Exception e, HttpServletRequest req) {
        if (isDemo(req)) {
            if (e instanceof MethodArgumentNotValidException mv) {
                String msg = mv.getBindingResult().getFieldErrors().stream()
                        .map(fe -> fe.getField() + ": " + fe.getDefaultMessage())
                        .findFirst()
                        .orElse("Помилка валідації параметрів запиту");
                return buildDemo(HttpStatus.BAD_REQUEST, 400, "validation", msg, List.of(msg));
            }
            if (e instanceof HttpMessageNotReadableException || e instanceof MissingServletRequestParameterException
                    || e instanceof IllegalArgumentException) {
                String msg = e.getMessage() != null ? e.getMessage() : "Некоректний формат запиту";
                return buildDemo(HttpStatus.BAD_REQUEST, 400, "validation", msg, List.of(msg));
            }
            if (e instanceof ErrorResponse er) {
                int code = er.getStatusCode().value();
                String msg = "Помилка запиту (" + code + ")";
                return buildDemo(er.getStatusCode(), code, "api", msg, List.of(msg));
            }
            log.error("Unhandled demo error: {}", e.getClass().getName());
            return buildDemo(HttpStatus.INTERNAL_SERVER_ERROR, 500, "server",
                    "Внутрішня помилка сервера", List.of());
        }
        if (e instanceof MethodArgumentNotValidException) return build(HttpStatus.BAD_REQUEST, "error.validation");
        if (e instanceof HttpMessageNotReadableException) return build(HttpStatus.BAD_REQUEST, "error.request");
        if (e instanceof ErrorResponse er) return build(er.getStatusCode(), "error.request");
        log.error("Unhandled error: {}", e.getClass().getName());
        return build(HttpStatus.INTERNAL_SERVER_ERROR, "error.internal");
    }
}
