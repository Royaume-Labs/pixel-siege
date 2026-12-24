import { OTPField } from '@base-ui/react/otp-field'

export interface BaseOtpFieldProps {
  label: string
  length: number
}

export function BaseOtpField({ label, length }: BaseOtpFieldProps) {
  return (
    <OTPField.Root
      length={length}
      validationType="alphanumeric"
      aria-label={label}
      className="bui-inline"
    >
      {Array.from({ length }, (_, index) => (
        <OTPField.Input
          key={index}
          className="bui-control bui-control--digit ui-panel"
        />
      ))}
    </OTPField.Root>
  )
}
