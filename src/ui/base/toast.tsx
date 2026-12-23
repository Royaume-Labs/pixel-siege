import { Toast } from '@base-ui/react/toast'

export interface BaseToastProps {
  trigger: string
  title: string
  description: string
}

function ToastButton({ trigger, title, description }: BaseToastProps) {
  const manager = Toast.useToastManager()

  return (
    <>
      <button
        type="button"
        className="ui-button ui-button--secondary"
        onClick={() => manager.add({ title, description })}
      >
        {trigger}
      </button>
      <Toast.Portal>
        <Toast.Viewport className="bui-floating bui-toasts">
          {manager.toasts.map((toast) => (
            <Toast.Root
              key={toast.id}
              toast={toast}
              className="bui-toast ui-panel"
            >
              <Toast.Title className="bui-subtitle" />
              <Toast.Description />
            </Toast.Root>
          ))}
        </Toast.Viewport>
      </Toast.Portal>
    </>
  )
}

export function BaseToast(props: {
  trigger: string
  title: string
  description: string
}) {
  return (
    <Toast.Provider>
      <ToastButton {...props} />
    </Toast.Provider>
  )
}
