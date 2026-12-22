import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { getMockExamSupply, type MockExamSupply } from "../../services/adminQuestionService";

// Warns the admin while there are too few questions for a mock exam, whatever
// the cause (archived or deleted questions, subjects left out of the exam).
// Shows nothing when there are enough, or when the numbers can't be loaded.
// Asks again whenever `changeKey` changes: pass something that changes when
// questions are added, archived, moved or deleted.
const MockExamSupplyNotice = ({ changeKey }: { changeKey: unknown }) => {
    const { t } = useTranslation();
    const [supply, setSupply] = useState<MockExamSupply | null>(null);

    useEffect(() => {
        let active = true;
        getMockExamSupply()
            .then(data => { if (active) setSupply(data); })
            .catch(() => { if (active) setSupply(null); });
        // A slow answer from before the latest change must not replace the newer one.
        return () => { active = false; };
    }, [changeKey]);

    const tooFew = supply !== null && supply.available < supply.required;
    if (!tooFew) return null;
    return <p role="alert">{t("questionBank.tooFewForMockExam", { ...supply })}</p>;
};

export default MockExamSupplyNotice;
