package com.rackguard.rackguardserver.demo;

import com.rackguard.rackguardserver.demo.DemoModels.*;
import com.rackguard.rackguardserver.model.AccessRequest;
import com.rackguard.rackguardserver.model.Door;
import com.rackguard.rackguardserver.model.DoorEvent;
import com.rackguard.rackguardserver.model.Room;
import com.rackguard.rackguardserver.repository.BaseRepository;
import com.rackguard.rackguardserver.repository.DbObjectsRepository.ActivePermission;
import com.rackguard.rackguardserver.repository.DbObjectsRepository.AnomalyRow;
import com.rackguard.rackguardserver.util.Const;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Map;

@Repository
public class DemoDataRepository extends BaseRepository {

    private record TableSpec<T>(String key, String selectSql, String countSql,
                                List<String> columns, Map<String, String> sortColumns,
                                String defaultSort, String defaultDir, RowMapper<T> mapper) {}

    private static final RowMapper<UserRow> USER_MAPPER = (rs, n) -> new UserRow(
            rs.getInt("UserId"), rs.getString("Name"), rs.getString("Email"),
            rs.getString("Role"), rs.getString("RfidTag"), rs.getBoolean("IsActive"));

    private static final RowMapper<Room> ROOM_MAPPER = (rs, n) -> new Room(
            rs.getInt("RoomId"), rs.getString("Name"), rs.getString("Description"));

    private static final RowMapper<Door> DOOR_MAPPER = (rs, n) -> new Door(
            rs.getInt("DoorId"), rs.getInt("RoomId"), rs.getString("Name"), rs.getString("Esp32DeviceId"));

    private static final RowMapper<AccessRequest> REQUEST_MAPPER = (rs, n) -> new AccessRequest(
            rs.getInt("RequestId"), rs.getInt("UserId"), rs.getInt("RoomId"), intOrNull(rs, "ApproverId"),
            rs.getString("Purpose"), ts(rs, "StartTime"), ts(rs, "EndTime"), rs.getString("Status"));

    private static final RowMapper<DoorEvent> EVENT_MAPPER = (rs, n) -> new DoorEvent(
            rs.getInt("EventId"), rs.getInt("DoorId"), intOrNull(rs, "UserId"), intOrNull(rs, "RequestId"),
            rs.getString("EventType"), ts(rs, "EventTime"), rs.getBoolean("IsAnomaly"), rs.getString("Note"));

    private static final RowMapper<AnomalyRow> ANOMALY_MAPPER = (rs, n) -> new AnomalyRow(
            rs.getInt("EventId"), rs.getString("DoorName"), rs.getString("RoomName"), rs.getString("VisitorName"),
            rs.getString("EventType"), ts(rs, "EventTime"), rs.getString("Note"));

    private static final RowMapper<ActivePermission> PERMISSION_MAPPER = (rs, n) -> new ActivePermission(
            rs.getInt("RequestId"), rs.getInt("UserId"), rs.getString("VisitorName"), rs.getInt("RoomId"),
            rs.getString("RoomName"), ts(rs, "StartTime"), ts(rs, "EndTime"));

    private static final RowMapper<RelatedRequestRow> RELATED_MAPPER = (rs, n) -> new RelatedRequestRow(
            rs.getInt("RequestId"), rs.getInt("UserId"), rs.getString("UserName"), rs.getString("UserRole"),
            rs.getBoolean("UserActive"), rs.getInt("RoomId"), rs.getString("RoomName"), rs.getString("RoomDescription"),
            intOrNull(rs, "ApproverId"), rs.getString("ApproverName"), rs.getString("Purpose"),
            ts(rs, "StartTime"), ts(rs, "EndTime"), rs.getString("Status"),
            rs.getString("DoorNames"), rs.getInt("DoorCount"), rs.getInt("EventCount"),
            rs.getString("LastEventType"), ts(rs, "LastEventTime"), rs.getString("LastEventNote"));

    private static final Map<String, TableSpec<?>> TABLES = Map.of(
            "users", new TableSpec<>(
                    "users",
                    "SELECT UserId, Name, Email, Role, RfidTag, IsActive FROM dbo.Users",
                    "SELECT COUNT_BIG(*) FROM dbo.Users",
                    List.of("userId", "name", "email", "role", "rfidTag", "isActive"),
                    Map.of("userId", "UserId", "name", "Name", "email", "Email",
                            "role", "Role", "rfidTag", "RfidTag", "isActive", "IsActive"),
                    "userId", "asc", USER_MAPPER),
            "rooms", new TableSpec<>(
                    "rooms",
                    "SELECT RoomId, Name, Description FROM dbo.Rooms",
                    "SELECT COUNT_BIG(*) FROM dbo.Rooms",
                    List.of("roomId", "name", "description"),
                    Map.of("roomId", "RoomId", "name", "Name", "description", "Description"),
                    "roomId", "asc", ROOM_MAPPER),
            "doors", new TableSpec<>(
                    "doors",
                    "SELECT DoorId, RoomId, Name, Esp32DeviceId FROM dbo.Doors",
                    "SELECT COUNT_BIG(*) FROM dbo.Doors",
                    List.of("doorId", "roomId", "name", "esp32DeviceId"),
                    Map.of("doorId", "DoorId", "roomId", "RoomId", "name", "Name", "esp32DeviceId", "Esp32DeviceId"),
                    "doorId", "asc", DOOR_MAPPER),
            "access_requests", new TableSpec<>(
                    "access_requests",
                    "SELECT RequestId, UserId, RoomId, ApproverId, Purpose, StartTime, EndTime, Status FROM dbo.AccessRequests",
                    "SELECT COUNT_BIG(*) FROM dbo.AccessRequests",
                    List.of("requestId", "userId", "roomId", "approverId", "purpose", "startTime", "endTime", "status"),
                    Map.of("requestId", "RequestId", "userId", "UserId", "roomId", "RoomId",
                            "approverId", "ApproverId", "purpose", "Purpose", "startTime", "StartTime",
                            "endTime", "EndTime", "status", "Status"),
                    "requestId", "desc", REQUEST_MAPPER),
            "door_events", new TableSpec<>(
                    "door_events",
                    "SELECT EventId, DoorId, UserId, RequestId, EventType, EventTime, IsAnomaly, Note FROM dbo.DoorEvents",
                    "SELECT COUNT_BIG(*) FROM dbo.DoorEvents",
                    List.of("eventId", "doorId", "userId", "requestId", "eventType", "eventTime", "isAnomaly", "note"),
                    Map.of("eventId", "EventId", "doorId", "DoorId", "userId", "UserId", "requestId", "RequestId",
                            "eventType", "EventType", "eventTime", "EventTime", "isAnomaly", "IsAnomaly", "note", "Note"),
                    "eventId", "desc", EVENT_MAPPER),
            "vw_anomalies", new TableSpec<>(
                    "vw_anomalies",
                    "SELECT EventId, DoorName, RoomName, VisitorName, EventType, EventTime, Note FROM dbo.vw_Anomalies",
                    "SELECT COUNT_BIG(*) FROM dbo.vw_Anomalies",
                    List.of("eventId", "doorName", "roomName", "visitorName", "eventType", "eventTime", "note"),
                    Map.of("eventId", "EventId", "doorName", "DoorName", "roomName", "RoomName",
                            "visitorName", "VisitorName", "eventType", "EventType", "eventTime", "EventTime", "note", "Note"),
                    "eventTime", "desc", ANOMALY_MAPPER),
            "vw_active_permissions", new TableSpec<>(
                    "vw_active_permissions",
                    "SELECT RequestId, UserId, VisitorName, RoomId, RoomName, StartTime, EndTime FROM dbo.vw_ActivePermissions",
                    "SELECT COUNT_BIG(*) FROM dbo.vw_ActivePermissions",
                    List.of("requestId", "userId", "visitorName", "roomId", "roomName", "startTime", "endTime"),
                    Map.of("requestId", "RequestId", "userId", "UserId", "visitorName", "VisitorName",
                            "roomId", "RoomId", "roomName", "RoomName", "startTime", "StartTime", "endTime", "EndTime"),
                    "endTime", "asc", PERMISSION_MAPPER)
    );

    private static final Map<String, String> RELATED_SORTS = Map.of(
            "requestId", "a.RequestId",
            "userName", "u.Name",
            "roomName", "r.Name",
            "startTime", "a.StartTime",
            "endTime", "a.EndTime",
            "status", "a.Status",
            "eventCount", "ev.EventCount"
    );

    private static final List<String> ROLES = List.of(Const.ADMIN, Const.VISITOR);
    private static final List<String> STATUSES = List.of(
            Const.CREATED, Const.APPROVED, Const.REJECTED,
            Const.CANCELED, Const.EXPIRED, Const.COMPLETED, Const.CONFIRMED);
    private static final List<String> EVENT_TYPES = List.of(
            Const.OPENED, Const.CLOSED, Const.TAMPER, Const.TEMPERATURE,
            Const.EXIT_BUTTON, Const.COMMAND_ISSUED, Const.RFID_GRANTED, Const.RFID_DENIED,
            "ReedState", "Failure", "SystemAudit");

    public DemoDataRepository(JdbcTemplate jdbc) {
        super(jdbc);
    }

    public PageResponse<?> queryTable(String tableKey, int page, int size, String sortBy, String sortDir) {
        TableSpec<?> spec = TABLES.get(tableKey == null ? "" : tableKey.toLowerCase());
        if (spec == null) {
            throw new IllegalArgumentException("Unknown table or view: " + tableKey);
        }
        return executePaged(spec, page, size, sortBy, sortDir);
    }

    private <T> PageResponse<T> executePaged(TableSpec<T> spec, int page, int size, String sortBy, String sortDir) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        String resolvedSortKey = (sortBy != null && spec.sortColumns().containsKey(sortBy)) ? sortBy : spec.defaultSort();
        String sqlColumn = spec.sortColumns().get(resolvedSortKey);
        String resolvedDir = resolveDirection(sortDir, spec.defaultDir());

        Long totalObj = jdbc.queryForObject(spec.countSql(), Long.class);
        long total = totalObj == null ? 0L : totalObj;

        String sql = spec.selectSql() + " ORDER BY " + sqlColumn + " " + resolvedDir.toUpperCase()
                + " OFFSET ? ROWS FETCH NEXT ? ROWS ONLY";
        List<T> items = jdbc.query(sql, spec.mapper(), safePage * safeSize, safeSize);

        return new PageResponse<>(spec.key(), spec.columns(), items, safePage, safeSize, total, resolvedSortKey, resolvedDir);
    }

    public PageResponse<RelatedRequestRow> queryRelated(int page, int size, String sortBy, String sortDir) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        String resolvedSortKey = (sortBy != null && RELATED_SORTS.containsKey(sortBy)) ? sortBy : "requestId";
        String sqlColumn = RELATED_SORTS.get(resolvedSortKey);
        String resolvedDir = resolveDirection(sortDir, "desc");

        Long totalObj = jdbc.queryForObject("SELECT COUNT_BIG(*) FROM dbo.AccessRequests", Long.class);
        long total = totalObj == null ? 0L : totalObj;

        String sql = """
                SELECT a.RequestId, a.UserId, u.Name AS UserName, u.Role AS UserRole, u.IsActive AS UserActive,
                       a.RoomId, r.Name AS RoomName, r.Description AS RoomDescription,
                       a.ApproverId, ap.Name AS ApproverName,
                       a.Purpose, a.StartTime, a.EndTime, a.Status,
                       ISNULL(dr.DoorNames, N'') AS DoorNames,
                       ISNULL(dr.DoorCount, 0) AS DoorCount,
                       ISNULL(ev.EventCount, 0) AS EventCount,
                       le.EventType AS LastEventType,
                       le.EventTime AS LastEventTime,
                       le.Note AS LastEventNote
                FROM dbo.AccessRequests a
                INNER JOIN dbo.Users u ON a.UserId = u.UserId
                INNER JOIN dbo.Rooms r ON a.RoomId = r.RoomId
                LEFT JOIN dbo.Users ap ON a.ApproverId = ap.UserId
                OUTER APPLY (
                    SELECT COUNT(*) AS DoorCount,
                           STUFF((SELECT N', ' + d2.Name FROM dbo.Doors d2 WHERE d2.RoomId = r.RoomId
                                  ORDER BY d2.DoorId FOR XML PATH(''), TYPE).value('.', 'NVARCHAR(MAX)'), 1, 2, N'') AS DoorNames
                    FROM dbo.Doors d WHERE d.RoomId = r.RoomId
                ) dr
                OUTER APPLY (
                    SELECT COUNT(*) AS EventCount FROM dbo.DoorEvents e WHERE e.RequestId = a.RequestId
                ) ev
                OUTER APPLY (
                    SELECT TOP 1 e2.EventType, e2.EventTime, e2.Note
                    FROM dbo.DoorEvents e2
                    WHERE e2.RequestId = a.RequestId
                    ORDER BY e2.EventTime DESC, e2.EventId DESC
                ) le
                ORDER BY """ + " " + buildRelatedOrderBy(sqlColumn, resolvedDir)
                + " OFFSET ? ROWS FETCH NEXT ? ROWS ONLY";

        List<RelatedRequestRow> items = jdbc.query(sql, RELATED_MAPPER, safePage * safeSize, safeSize);
        List<String> columns = List.of("requestId", "userName", "roomName", "doorNames", "purpose",
                "startTime", "endTime", "status", "approverName", "eventCount", "lastEventType", "lastEventNote");
        return new PageResponse<>("related", columns, items, safePage, safeSize, total, resolvedSortKey, resolvedDir);
    }

    public LookupResponse lookups() {
        List<UserRow> users = jdbc.query(
                "SELECT UserId, Name, Email, Role, RfidTag, IsActive FROM dbo.Users ORDER BY UserId", USER_MAPPER);
        List<Room> rooms = jdbc.query("SELECT RoomId, Name, Description FROM dbo.Rooms ORDER BY RoomId", ROOM_MAPPER);
        List<LookupDoor> doors = jdbc.query("""
                SELECT d.DoorId, d.RoomId, r.Name AS RoomName, d.Name, d.Esp32DeviceId
                FROM dbo.Doors d
                INNER JOIN dbo.Rooms r ON d.RoomId = r.RoomId
                ORDER BY d.DoorId
                """, (rs, n) -> new LookupDoor(
                rs.getInt("DoorId"), rs.getInt("RoomId"), rs.getString("RoomName"),
                rs.getString("Name"), rs.getString("Esp32DeviceId")));
        Integer dateFirst = jdbc.queryForObject("SELECT @@DATEFIRST", Integer.class);
        return new LookupResponse(users, rooms, doors, ROLES, STATUSES, EVENT_TYPES, dateFirst == null ? 7 : dateFirst);
    }

    public int fnTotalApprovedRequestsByRoom(String roomName) {
        Integer value = jdbc.queryForObject("SELECT dbo.fn_TotalApprovedRequestsByRoom(?)", Integer.class, roomName);
        return value == null ? 0 : value;
    }

    public int fnCountActiveUsersByRole(String role) {
        Integer value = jdbc.queryForObject("SELECT dbo.fn_CountActiveUsersByRole(?)", Integer.class, role);
        return value == null ? 0 : value;
    }

    public List<EventAfterAvgRow> fnEventsAfterAverageTime() {
        return jdbc.query(
                "SELECT EventId, DoorId, EventType, EventTime FROM dbo.fn_EventsAfterAverageTime() ORDER BY EventTime DESC, EventId DESC",
                (rs, n) -> new EventAfterAvgRow(
                        rs.getInt("EventId"), rs.getInt("DoorId"),
                        rs.getString("EventType"), ts(rs, "EventTime")));
    }

    public OverviewResponse overview() {
        List<RoleCount> byRole = ROLES.stream()
                .map(role -> new RoleCount(role, fnCountActiveUsersByRole(role)))
                .toList();
        List<Room> rooms = jdbc.query("SELECT RoomId, Name, Description FROM dbo.Rooms ORDER BY RoomId", ROOM_MAPPER);
        List<RoomApprovedCount> byRoom = rooms.stream()
                .map(r -> new RoomApprovedCount(r.roomId(), r.name(), fnTotalApprovedRequestsByRoom(r.name())))
                .toList();
        int afterAvgCount = fnEventsAfterAverageTime().size();
        return new OverviewResponse(byRole, byRoom, afterAvgCount);
    }

    public int updateRequestStatus(Integer requestId, String status) {
        return jdbc.update("UPDATE dbo.AccessRequests SET Status = ? WHERE RequestId = ?", status, requestId);
    }

    public int deleteUser(Integer userId) {
        return jdbc.update("DELETE FROM dbo.Users WHERE UserId = ?", userId);
    }

    public int insertRejectedRequestWithoutEvents(Integer userId, Integer roomId, java.time.LocalDateTime start, java.time.LocalDateTime end) {
        return jdbc.update("""
                INSERT INTO dbo.AccessRequests (UserId, RoomId, Purpose, StartTime, EndTime, Status)
                VALUES (?, ?, ?, ?, ?, 'Rejected')
                """, userId, roomId, "Демо відхилена заявка (без подій DoorEvents)", start, end);
    }

    public int deleteEventsForRejectedRequests(Integer roomId) {
        return jdbc.update("""
                DELETE FROM dbo.DoorEvents
                WHERE RequestId IN (
                    SELECT RequestId FROM dbo.AccessRequests
                    WHERE RoomId = ? AND Status = 'Rejected'
                )
                """, roomId);
    }

    private static String buildRelatedOrderBy(String sqlColumn, String resolvedDir) {
        String dir = resolvedDir.toUpperCase();
        if ("a.RequestId".equals(sqlColumn)) {
            return sqlColumn + " " + dir;
        }
        return sqlColumn + " " + dir + ", a.RequestId DESC";
    }

    private static String resolveDirection(String dir, String defaultDir) {
        if ("asc".equalsIgnoreCase(dir)) return "asc";
        if ("desc".equalsIgnoreCase(dir)) return "desc";
        return defaultDir;
    }
}
