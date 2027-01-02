import * as React from "react";

interface CardProps {
    title: string;
    /** A key number shown on the title line, after the title. */
    value?: React.ReactNode;
    children: React.ReactNode;
}

const Card = ({ title, value, children }: CardProps) => {
    return (
        <div className="card">
            <h3 className="card-title">
                {title}
                {value !== undefined && <span className="card-title-value">{value}</span>}
            </h3>

            <div className="card-content">
                {children}
            </div>
        </div>
    );
};

interface CardRowProps {
    label: string;
    /** The value; a row without one is a label only. */
    children?: React.ReactNode;
}

/** One row of a card: a label, and its value on the line under it. */
export const CardRow = ({label, children}: CardRowProps) => (
    <div className="card-row">
        <span>{label}</span>
        {children !== undefined && <span>{children}</span>}
    </div>
);

export default Card;
