import profileRoutes from "./profile/profile.routes";
import scheduleRoutes from "./schedule/schedule.routes";
import attendanceRoutes from "./attendance/attendance.routes";
import assignmentsRoutes from "./assignments/assignments.routes";
import gradesRoutes from "./grades/grades.routes";
import financeRoutes from "./finance/finance.routes";
import cooperativeRoutes from "./cooperative";
import homeroomRoutes from "./homeroom/homeroom.routes";
import libraryRoutes from "./library/library.routes";

const moduleRoutes = [...profileRoutes, ...scheduleRoutes, ...attendanceRoutes, ...assignmentsRoutes, ...gradesRoutes, ...financeRoutes, ...cooperativeRoutes, ...homeroomRoutes, ...libraryRoutes];

export default moduleRoutes;
