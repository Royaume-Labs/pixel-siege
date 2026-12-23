import { OTPField } from '@base-ui/react/otp-field'

/** @param {{ label: string, length: number }} props */
export function BaseOtpField({ label, length }: { label: string; length: number }) {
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
