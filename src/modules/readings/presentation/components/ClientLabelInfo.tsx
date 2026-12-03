import { Tooltip } from "@/shared/presentation/components/common/Tooltip/Tooltip";
import { truncateText } from "@/shared/utils/text/truncate-text";
import { IdCard, User } from "lucide-react";

interface ClientLabelInfoProps {
  clientName: string;
  clientId: string;
}

export const ClientLabelInfo = ({ clientName, clientId }: ClientLabelInfoProps) => {
  return (
    <div >
      <div className="cr-client-badge">
        <IdCard size={16} />
        <span className="cr-client-id">{clientId}</span>
        <span style={{ margin: '0 5px', color: '#0067f8ff' }}>|</span>
        <User size={16} />
        <Tooltip content={clientName} followCursor={false} themeColor="yellow">
          <span className="cr-client-name">
            {truncateText(clientName, 35)}
          </span>
        </Tooltip>
      </div>
    </div>
  );
};