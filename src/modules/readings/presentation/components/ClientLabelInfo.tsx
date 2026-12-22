import { Tooltip } from '@/shared/presentation/components/common/Tooltip/Tooltip';
import { truncateText } from '@/shared/utils/text/truncate-text';
import { IdCard, User } from 'lucide-react';
import './ClientLabelInfo.css';

interface ClientLabelInfoProps {
  clientName: string;
  clientId: string;
}

export const ClientLabelInfo = ({
  clientName,
  clientId
}: ClientLabelInfoProps) => {
  return (
    <div>
      <div className="cr-client-badge cr-client-badge--compact">
        <span className="cr-client-item">
          <IdCard size={14} className="cr-client-item-icon" />
          <span className="cr-client-id">{clientId}</span>
        </span>
        <span className="cr-client-divider" aria-hidden="true">
          |
        </span>
        <span className="cr-client-item">
          <User size={14} className="cr-client-item-icon" />
          <Tooltip content={clientName} followCursor={false} themeColor="yellow">
            <span className="cr-client-name">
              {truncateText(clientName, 35)}
            </span>
          </Tooltip>
        </span>
      </div>
    </div>
  );
};
