import RegisterForm from "../../components/auth/RegisterForm";
import TinLidLayout from "../../components/auth/TinLidLayout";

const RegisterPage = () => {
    return (
        <TinLidLayout showEmblem={false}>
            <RegisterForm />
        </TinLidLayout>
    );
};

export default RegisterPage;
