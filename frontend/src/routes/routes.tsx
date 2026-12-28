import {createRoutesFromElements, Navigate, Route} from "react-router-dom";
import LoginPage from "../pages/Login/LoginPage";
import HomePage from "../pages/Home/HomePage";
import Layout from "../components/layout/Layout";
import PracticePage from "../pages/Practice/PracticePage";
import MockExamPage from "../pages/MockExam/MockExamPage";
import ProfilePage from "../pages/Profile/ProfilePage";
import ResultPage from "../pages/Results/ResultPage";
import ExamPage from "../pages/Exam/ExamPage";
import PracticeSubjectsPage from "../pages/Practice/PracticeSubjectsPage";
import RandomPracticePage from "../pages/Practice/RandomPracticePage";
import WeakPracticePage from "../pages/Practice/WeakPracticePage";
import PracticeQuestionsPage from "../pages/Practice/PracticeQuestionsPage";
import RegisterPage from "../pages/Register/RegisterPage";
import ResetPasswordPage from "../pages/ResetPassword/ResetPasswordPage";
import ForgotPasswordPage from "../pages/ForgotPassword/ForgotPasswordPage";
import LogoutPage from "../pages/Logout/LogoutPage";
import OAuth2RedirectPage from "../pages/OAuth2Redirect/OAuth2RedirectPage";
import ProtectedRoute from "../components/auth/ProtectedRoute";
import AdminRoute from "../components/auth/AdminRoute";
import QuestionBankPage from "../pages/Admin/QuestionBankPage";
import UsersPage from "../pages/Admin/UsersPage";
import UserDetailPage from "../pages/Admin/UserDetailPage";
import SubjectsPage from "../pages/Admin/SubjectsPage";
import { ADMIN_START_PATH } from "../components/admin/adminPages";
import AdminFeedbackPage from "../pages/Admin/AdminFeedbackPage";
import RootLayout from "../components/layout/RootLayout";
import LazyStatisticsPage from "../pages/Statistics/LazyStatisticsPage";
import RouteErrorPage from "../pages/RouteError/RouteErrorPage";
import NotFoundPage from "../pages/NotFound/NotFoundPage";

// The app's route tree. Kept in its own file so tests can use the same routes
// with a memory router (see __tests__/routes/AppRoutes.test.tsx).
// errorElement: a page that can't be shown gets a message with "Försök igen"
// instead of the router's technical error page. The inner one, around the
// logged-in pages, keeps the menu in view.
export const routes = createRoutesFromElements(
        <Route element={<RootLayout />} errorElement={<RouteErrorPage />}>

                {/* Public Routes */}
                <Route path="/login" element={ <LoginPage /> } />
                <Route path="/logout" element={ <LogoutPage /> } />
                <Route path="/register" element={ <RegisterPage /> } />
                <Route path="/reset-password" element={ <ResetPasswordPage /> } />
                <Route path="/forgot-password" element={ <ForgotPasswordPage /> } />
                <Route path="/oauth2/redirect" element={ <OAuth2RedirectPage /> } />

                {/* Protected Routes */}
                <Route element={<ProtectedRoute />} >

                    <Route element={ <Layout /> }>
                      <Route errorElement={<RouteErrorPage />}>

                        <Route path="/dashboard" element={<HomePage />} />

                        <Route path="/practice" element={<PracticePage />} />
                        <Route path="/practice/subjects" element={<PracticeSubjectsPage />} />
                        <Route path="/practice/subjects/:subject" element={<PracticeQuestionsPage />} />
                        <Route path="/practice/random" element={<RandomPracticePage />} />
                        <Route path="/practice/weak" element={<WeakPracticePage />} />

                        <Route path="/mockexam" element={<MockExamPage />} />
                        <Route path="/exam" element={<ExamPage />} />
                        <Route path="/result" element={<ResultPage />} />

                        <Route path="/statistics" element={<LazyStatisticsPage />} />

                        <Route path="/profile" element={<ProfilePage />} />

                        <Route element={<AdminRoute />}>
                            {/* Admin opens Deltagare; the old start page address still works */}
                            <Route path="/admin" element={<Navigate to={ADMIN_START_PATH} replace />} />
                            <Route path="/admin/subjects" element={<SubjectsPage />} />
                            <Route path="/admin/questions" element={<QuestionBankPage />} />
                            <Route path="/admin/users" element={<UsersPage />} />
                            <Route path="/admin/users/:userId" element={<UserDetailPage />} />
                            <Route path="/admin/feedback" element={<AdminFeedbackPage />} />
                        </Route>

                      </Route>
                    </Route>
                </Route>

                {/* Default route */}
                <Route
                    path="/"
                    element={<Navigate to="/dashboard" replace /> }
                />

                {/* Unknown route */}
                <Route
                    path="*"
                    element={<NotFoundPage />}
                />

        </Route>
);
