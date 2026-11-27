package com.rackguard.rackguardserver.demo;

import com.rackguard.rackguardserver.model.Room;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.util.List;

public final class DemoModels {
    private DemoModels() {}

    public record ProcResponse(boolean ok, String object, int rowsAffected, int returnValue, List<String> messages) {}

    public record ErrorResponse(boolean ok, int code, String source, String message,
                                List<String> messages, OffsetDateTime timestamp) {}

    public record ScalarResponse(boolean ok, String object, int value) {}

    public record EventAfterAvgRow(Integer eventId, Integer doorId, String eventType, LocalDateTime eventTime) {}

    public record TableFunctionResponse(boolean ok, String object, List<EventAfterAvgRow> rows) {}

    public record PageResponse<T>(String source, List<String> columns, List<T> items,
                                  int page, int size, long total, String sortBy, String sortDir) {}

    public record UserRow(Integer userId, String name, String email, String role, String rfidTag, boolean isActive) {}

    public record RelatedRequestRow(Integer requestId, Integer userId, String userName, String userRole,
                                    boolean userActive, Integer roomId, String roomName, String roomDescription,
                                    Integer approverId, String approverName, String purpose,
                                    LocalDateTime startTime, LocalDateTime endTime, String status,
                                    String doorNames, int doorCount, int eventCount,
                                    String lastEventType, LocalDateTime lastEventTime, String lastEventNote) {}

    public record LookupDoor(Integer doorId, Integer roomId, String roomName, String name, String esp32DeviceId) {}

    public record LookupResponse(List<UserRow> users, List<Room> rooms, List<LookupDoor> doors,
                                 List<String> roles, List<String> statuses, List<String> eventTypes,
                                 int dbDateFirst) {}

    public record RoleCount(String role, int activeCount) {}

    public record RoomApprovedCount(Integer roomId, String roomName, int approvedCount) {}

    public record OverviewResponse(List<RoleCount> activeUsersByRole,
                                   List<RoomApprovedCount> approvedRequestsByRoom,
                                   int eventsAfterAverageCount) {}

    public record InsertRoomBody(@NotBlank String name, String description) {}

    public record InsertAccessRequestBody(@NotNull Integer userId, @NotNull Integer roomId,
                                          @NotBlank String purpose, @NotNull LocalDateTime startTime,
                                          @NotNull LocalDateTime endTime) {}

    public record ToggleUserStatusBody(@NotNull Integer userId, @NotNull Boolean isActive) {}

    public record ClearDoorDeviceBody(@NotNull Integer doorId) {}

    public record SafeInsertDoorEventBody(@NotNull Integer doorId, @NotBlank String eventType) {}

    public record CategorizeEventsBody(@NotNull Integer doorId) {}

    public record DeleteRejectedCursorBody(@NotNull Integer roomId, @NotNull Integer k) {}

    public record FetchEverySecondEventBody(@NotNull Integer doorId) {}

    public record UpdateRequestStatusBody(@NotBlank String status) {}

    public record SeedRejectedRequestBody(@NotNull Integer userId, @NotNull Integer roomId) {}
}
