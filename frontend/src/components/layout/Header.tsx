import "../../styles/header.css";
import logo from "../../assets/images/tin-box/stag-brass.png";
import { Menu } from "lucide-react";
import { useTranslation } from "react-i18next";

interface HeaderProps {
    onMenuToggle: () => void;
}

const Header = ({ onMenuToggle }: HeaderProps) => {
    const { t } = useTranslation();

    return (
        <header className="header">
            <div className="header-left">
                <button
                    type="button"
                    className="menu-toggle"
                    onClick={onMenuToggle}
                    aria-label={t("layout.menuAria")}
                >
                    <Menu size={24} />
                </button>

                <img
                    src={logo}
                    alt={t("brand.logoAlt")}
                    className="header-logo"
                />
                <h1>{t("layout.appTitle")}</h1>
            </div>
        </header>
    );
};

export default Header;
