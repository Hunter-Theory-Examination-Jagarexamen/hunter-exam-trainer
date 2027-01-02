import {Outlet, ScrollRestoration} from "react-router-dom";
import ServerStatusBanner from "../common/ServerStatusBanner";

// Shown on every page, above the page itself (<Outlet /> is where the page goes).
// ScrollRestoration: a new page starts at the top, and the browser's back button
// returns to where the user was, if the page is that long before its data has loaded.
const RootLayout = () => (
    <>
        <ServerStatusBanner />
        <Outlet />
        <ScrollRestoration />
    </>
);

export default RootLayout;
