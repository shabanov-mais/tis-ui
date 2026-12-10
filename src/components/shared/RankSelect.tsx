import { useEffect, useState } from "react";
import { ranksAPI, type UserRankOption } from "../../services/api";
import "./RankSelect.css";

interface Props {
  value: string;
  onChange: (value: string) => void;
  style?: React.CSSProperties;
  className?: string;
}

export default function RankSelect({ value, onChange, style, className }: Props) {
  const [ranks, setRanks] = useState<UserRankOption[]>([]);

  useEffect(() => {
    let active = true;
    ranksAPI.getAll()
      .then((items) => { if (active) setRanks(items); })
      .catch(() => { if (active) setRanks([]); });
    return () => { active = false; };
  }, []);

  const selectedExists = ranks.some((rank) => rank.name === value);
  const selectableRanks = [
    ...ranks.filter((rank) => rank.isMilitary),
    ...ranks.filter((rank) => !rank.isMilitary),
  ];

  return (
    <select
      className={className ? `${className} rank-select` : "rank-select"}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      style={style}
    >
      <option value="" disabled hidden>Rütbə seçin</option>
      {value && !selectedExists && <option value={value}>{value} (mövcud)</option>}
      {selectableRanks.map((rank) => (
        <option key={rank.id} value={rank.name}>{rank.name}</option>
      ))}
    </select>
  );
}
