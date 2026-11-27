package com.rackguard.rackguardserver.demo;

import com.rackguard.rackguardserver.demo.DemoModels.ProcResponse;
import org.springframework.jdbc.core.ConnectionCallback;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.sql.CallableStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.SQLWarning;
import java.sql.Timestamp;
import java.sql.Types;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Component
public class DemoProcedureExecutor {

    public enum Procedure {
        SP_INSERT_ROOM("sp_InsertRoom", 2),
        SP_INSERT_ACCESS_REQUEST("sp_InsertAccessRequest", 5),
        SP_TOGGLE_USER_STATUS("sp_ToggleUserStatus", 2),
        SP_CLEAR_DOOR_DEVICE("sp_ClearDoorDevice", 1),
        SP_SAFE_INSERT_DOOR_EVENT("sp_SafeInsertDoorEvent", 2),
        SP_CATEGORIZE_EVENTS_BY_TIME("sp_CategorizeEventsByTime", 1),
        SP_DELETE_REJECTED_REQUESTS_CURSOR("sp_DeleteRejectedRequests_Cursor", 2),
        SP_FETCH_EVERY_SECOND_EVENT("sp_FetchEverySecondEvent", 1);

        private final String dbName;
        private final int argCount;

        Procedure(String dbName, int argCount) {
            this.dbName = dbName;
            this.argCount = argCount;
        }

        public String dbName() { return dbName; }
        public int argCount() { return argCount; }

        public String callSql() {
            String placeholders = String.join(", ", Collections.nCopies(argCount, "?"));
            return "{? = call dbo." + dbName + "(" + placeholders + ")}";
        }
    }

    private final JdbcTemplate jdbc;

    public DemoProcedureExecutor(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public ProcResponse execute(Procedure proc, Object... args) {
        if (args.length != proc.argCount()) {
            throw new IllegalArgumentException("Expected " + proc.argCount() + " arguments for " + proc.dbName());
        }
        return jdbc.execute((ConnectionCallback<ProcResponse>) con -> {
            try (CallableStatement cs = con.prepareCall(proc.callSql())) {
                cs.registerOutParameter(1, Types.INTEGER);
                for (int i = 0; i < args.length; i++) {
                    Object arg = args[i];
                    if (arg instanceof LocalDateTime ldt) {
                        cs.setTimestamp(i + 2, Timestamp.valueOf(ldt));
                    } else {
                        cs.setObject(i + 2, arg);
                    }
                }

                List<String> messages = new ArrayList<>();
                int rowsAffected = 0;

                boolean hasResult = cs.execute();
                collectWarnings(cs, messages);

                while (hasResult || cs.getUpdateCount() != -1) {
                    if (hasResult) {
                        try (ResultSet rs = cs.getResultSet()) {
                            while (rs != null && rs.next()) {
                                // Drain any unexpected result sets so trailing warnings are delivered
                            }
                        }
                    } else {
                        int updateCount = cs.getUpdateCount();
                        if (updateCount > 0) {
                            rowsAffected += updateCount;
                        }
                    }
                    collectWarnings(cs, messages);
                    hasResult = cs.getMoreResults();
                    collectWarnings(cs, messages);
                }

                collectWarnings(cs, messages);
                int returnValue = cs.getInt(1);
                return new ProcResponse(true, proc.dbName(), rowsAffected, returnValue, List.copyOf(messages));
            }
        });
    }

    private static void collectWarnings(CallableStatement cs, List<String> messages) throws SQLException {
        for (SQLWarning w = cs.getWarnings(); w != null; w = w.getNextWarning()) {
            String msg = w.getMessage();
            if (msg != null && !msg.isBlank()) {
                messages.add(msg);
            }
        }
        cs.clearWarnings();
    }
}
