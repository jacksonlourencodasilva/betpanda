import Text from "../Text/Text";
import Title from "../Title/Title";
import "./MetricValue.scss";

export interface MetricValueProps {
  label: string;
  value: string;
  "data-testid"?: string;
}

export const MetricValue = ({ label, value, "data-testid": dataTestId }: MetricValueProps) => {
  return (
    <div
      className="metric-value"
      data-testid={dataTestId}
    >
      <Title
        size="xs"
        as="span"
        className="metric-value__label"
        data-testid={dataTestId ? `${dataTestId}-label` : undefined}
      >
        {label}
      </Title>
      <Text
        bold
        size="m"
        as="span"
        className="metric-value__value"
        data-testid={dataTestId ? `${dataTestId}-value` : undefined}
      >
        {value}
      </Text>
    </div>
  );
};

export default MetricValue;
