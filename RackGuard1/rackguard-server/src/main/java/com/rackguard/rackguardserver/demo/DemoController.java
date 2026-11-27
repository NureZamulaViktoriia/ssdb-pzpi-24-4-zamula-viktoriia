package com.rackguard.rackguardserver.demo;

import com.rackguard.rackguardserver.demo.DemoModels.*;
import com.rackguard.rackguardserver.demo.DemoProcedureExecutor.Procedure;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/demo")
@Tag(name = "Demo: DB Defense Panel")
public class DemoController {

    private final DemoDataRepository repo;
    private final DemoProcedureExecutor proc;

    public DemoController(DemoDataRepository repo, DemoProcedureExecutor proc) {
        this.repo = repo;
        this.proc = proc;
    }

    // --- Data, views, related data, lookups, overview ---

    @GetMapping("/tables/{table}")
    @Operation(summary = "Read table or view with pagination and sorting")
    public PageResponse<?> table(@PathVariable String table,
                                 @RequestParam(defaultValue = "0") int page,
                                 @RequestParam(defaultValue = "10") int size,
                                 @RequestParam(required = false) String sortBy,
                                 @RequestParam(required = false) String sortDir) {
        return repo.queryTable(table, page, size, sortBy, sortDir);
    }

    @GetMapping("/related")
    @Operation(summary = "Read joined access requests with users, rooms, doors, and events")
    public PageResponse<RelatedRequestRow> related(@RequestParam(defaultValue = "0") int page,
                                                   @RequestParam(defaultValue = "10") int size,
                                                   @RequestParam(required = false) String sortBy,
                                                   @RequestParam(required = false) String sortDir) {
        return repo.queryRelated(page, size, sortBy, sortDir);
    }

    @GetMapping("/lookups")
    @Operation(summary = "Load lookup lists and database metadata for demo forms")
    public LookupResponse lookups() {
        return repo.lookups();
    }

    @GetMapping("/overview")
    @Operation(summary = "Overview counters computed by database functions")
    public OverviewResponse overview() {
        return repo.overview();
    }

    // --- Stored Procedures (all 8) ---

    @PostMapping("/procedures/insert-room")
    @Operation(summary = "Execute sp_InsertRoom")
    public ProcResponse insertRoom(@Valid @RequestBody InsertRoomBody b) {
        return proc.execute(Procedure.SP_INSERT_ROOM, b.name(), b.description());
    }

    @PostMapping("/procedures/insert-access-request")
    @Operation(summary = "Execute sp_InsertAccessRequest")
    public ProcResponse insertAccessRequest(@Valid @RequestBody InsertAccessRequestBody b) {
        return proc.execute(Procedure.SP_INSERT_ACCESS_REQUEST,
                b.userId(), b.roomId(), b.purpose(), b.startTime(), b.endTime());
    }

    @PostMapping("/procedures/toggle-user-status")
    @Operation(summary = "Execute sp_ToggleUserStatus")
    public ProcResponse toggleUserStatus(@Valid @RequestBody ToggleUserStatusBody b) {
        return proc.execute(Procedure.SP_TOGGLE_USER_STATUS, b.userId(), b.isActive());
    }

    @PostMapping("/procedures/clear-door-device")
    @Operation(summary = "Execute sp_ClearDoorDevice")
    public ProcResponse clearDoorDevice(@Valid @RequestBody ClearDoorDeviceBody b) {
        return proc.execute(Procedure.SP_CLEAR_DOOR_DEVICE, b.doorId());
    }

    @PostMapping("/procedures/safe-insert-door-event")
    @Operation(summary = "Execute sp_SafeInsertDoorEvent")
    public ProcResponse safeInsertDoorEvent(@Valid @RequestBody SafeInsertDoorEventBody b) {
        return proc.execute(Procedure.SP_SAFE_INSERT_DOOR_EVENT, b.doorId(), b.eventType());
    }

    @PostMapping("/procedures/categorize-events-by-time")
    @Operation(summary = "Execute sp_CategorizeEventsByTime")
    public ProcResponse categorizeEventsByTime(@Valid @RequestBody CategorizeEventsBody b) {
        return proc.execute(Procedure.SP_CATEGORIZE_EVENTS_BY_TIME, b.doorId());
    }

    @PostMapping("/procedures/delete-rejected-requests-cursor")
    @Operation(summary = "Execute sp_DeleteRejectedRequests_Cursor (cursor #1)")
    public ProcResponse deleteRejectedRequestsCursor(@Valid @RequestBody DeleteRejectedCursorBody b) {
        return proc.execute(Procedure.SP_DELETE_REJECTED_REQUESTS_CURSOR, b.roomId(), b.k());
    }

    @PostMapping("/procedures/rejected-request-seed")
    @Operation(summary = "Insert a Rejected request directly (without DoorEvents) for cursor #1 clean-delete demo")
    public ProcResponse seedRejectedRequest(@Valid @RequestBody SeedRejectedRequestBody b) {
        java.time.LocalDate nextWed = java.time.LocalDate.now()
                .with(java.time.temporal.TemporalAdjusters.next(java.time.DayOfWeek.WEDNESDAY));
        java.time.LocalDateTime start = nextWed.atTime(10, 0);
        java.time.LocalDateTime end = nextWed.atTime(12, 0);
        int rows = repo.insertRejectedRequestWithoutEvents(b.userId(), b.roomId(), start, end);
        return new ProcResponse(true, "AccessRequests (INSERT Rejected)", rows, 0,
                List.of("Створено відхилену заявку без пов'язаних записів у DoorEvents (кімната #" + b.roomId() + ")."));
    }

    @DeleteMapping("/procedures/rejected-request-events/{roomId}")
    @Operation(summary = "Delete DoorEvents linked to Rejected requests in a room so cursor #1 can delete them cleanly")
    public ProcResponse clearEventsForRejectedRequests(@PathVariable Integer roomId) {
        int rows = repo.deleteEventsForRejectedRequests(roomId);
        List<String> msgs = rows == 0
                ? List.of("Пов'язаних записів у DoorEvents для Rejected-заявок кімнати #" + roomId + " не знайдено.")
                : List.of("Видалено пов'язаних записів у DoorEvents: " + rows + ". Тепер курсор зможе видалити Rejected-заявки без FK-конфлікту.");
        return new ProcResponse(true, "DoorEvents (DELETE FK links)", rows, 0, msgs);
    }

    @PostMapping("/procedures/fetch-every-second-event")
    @Operation(summary = "Execute sp_FetchEverySecondEvent (cursor #2)")
    public ProcResponse fetchEverySecondEvent(@Valid @RequestBody FetchEverySecondEventBody b) {
        return proc.execute(Procedure.SP_FETCH_EVERY_SECOND_EVENT, b.doorId());
    }

    // --- Functions (all 3) ---

    @GetMapping("/functions/approved-requests-by-room")
    @Operation(summary = "Call scalar function dbo.fn_TotalApprovedRequestsByRoom")
    public ScalarResponse approvedByRoom(@RequestParam String roomName) {
        return new ScalarResponse(true, "fn_TotalApprovedRequestsByRoom", repo.fnTotalApprovedRequestsByRoom(roomName));
    }

    @GetMapping("/functions/active-users-by-role")
    @Operation(summary = "Call scalar function dbo.fn_CountActiveUsersByRole")
    public ScalarResponse activeUsersByRole(@RequestParam String role) {
        return new ScalarResponse(true, "fn_CountActiveUsersByRole", repo.fnCountActiveUsersByRole(role));
    }

    @GetMapping("/functions/events-after-average-time")
    @Operation(summary = "Call table-valued function dbo.fn_EventsAfterAverageTime")
    public TableFunctionResponse eventsAfterAverageTime() {
        return new TableFunctionResponse(true, "fn_EventsAfterAverageTime", repo.fnEventsAfterAverageTime());
    }

    // --- Direct DML for Triggers ---

    @PutMapping("/triggers/requests/{requestId}/status")
    @Operation(summary = "Update AccessRequests.Status directly to trigger trg_AuditRequestStatus")
    public ProcResponse updateRequestStatus(@PathVariable Integer requestId,
                                            @Valid @RequestBody UpdateRequestStatusBody b) {
        int rows = repo.updateRequestStatus(requestId, b.status());
        List<String> msgs = rows == 0
                ? List.of("Заявку #" + requestId + " не знайдено.")
                : List.of("Статус заявки #" + requestId + " оновлено на " + b.status() + ".");
        return new ProcResponse(true, "trg_AuditRequestStatus", rows, 0, msgs);
    }

    @DeleteMapping("/triggers/users/{userId}")
    @Operation(summary = "Delete user directly to trigger trg_PreventLastAdminDelete")
    public ProcResponse deleteUser(@PathVariable Integer userId) {
        int rows = repo.deleteUser(userId);
        List<String> msgs = rows == 0
                ? List.of("Користувача #" + userId + " не знайдено.")
                : List.of("Користувача #" + userId + " успішно видалено.");
        return new ProcResponse(true, "trg_PreventLastAdminDelete", rows, 0, msgs);
    }
}
