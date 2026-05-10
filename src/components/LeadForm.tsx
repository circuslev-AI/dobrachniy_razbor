import { useState } from "react";
import { leadInterestOptions } from "../data/testData";
import { Button } from "./Button";
import { Card } from "./Card";

type Props = {
  initialName?: string;
  onSubmit: (payload: { name: string; contact: string; interestType: string }) => void;
};

export const LeadForm = ({ initialName = "", onSubmit }: Props) => {
  const [name, setName] = useState(initialName);
  const [contact, setContact] = useState("");
  const [interestType, setInterestType] = useState(leadInterestOptions[0]);

  const disabled = !name.trim() || !contact.trim() || !interestType.trim();

  return (
    <Card>
      <h1>Заявка на полный разбор</h1>
      <div className="field">
        <label>Имя</label>
        <input value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="field">
        <label>Telegram или телефон</label>
        <input value={contact} onChange={(e) => setContact(e.target.value)} />
      </div>
      <div className="field">
        <label>Какой формат интересен?</label>
        <select value={interestType} onChange={(e) => setInterestType(e.target.value)}>
          {leadInterestOptions.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </div>
      <Button
        disabled={disabled}
        onClick={() =>
          onSubmit({
            name: name.trim(),
            contact: contact.trim(),
            interestType: interestType.trim(),
          })
        }
      >
        Оставить заявку
      </Button>
    </Card>
  );
};
