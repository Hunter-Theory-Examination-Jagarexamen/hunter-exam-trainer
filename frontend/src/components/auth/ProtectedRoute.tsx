import { Navigate, Outlet } from "react-router-dom";
import { getTokenStatus } from "../../utils/authToken";

const ProtectedRoute = () => {

    const status = getTokenStatus();

    // Checked before any protected page is shown, so an old login doesn't
    // have to wait for the backend to reject it. No login, or an old or
    // unreadable one, gets the plain login page, like on most websites; the
    // "session expired" message is only for a login that runs out while the
    // app is open (apiClient adds it when the backend rejects a request).
    // The old token is not removed here: a component must not change things
    // while rendering (React may render it twice). It is harmless: auth
    // requests don't send it, and the next login replaces it.
    if (status !== "valid") {
        return <Navigate to="/login" replace />
    }

    return <Outlet />;
};

export default ProtectedRoute;
