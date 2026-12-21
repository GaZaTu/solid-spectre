import { Component, createSignal, For, JSX } from "solid-js"
import { Button } from "./Button"
import { FormGroup } from "./Form.Group"
import { Input } from "./Input"
import { Modal } from "./Modal"
import { ModalStore, useModals } from "./Modal.Store"

export type ModalProps<T = any> = {
  resolve: (value?: T) => void
  reject: (error?: unknown) => void
}

export type ModalComponent<T = any> = Component<ModalProps<T>>

const createModalStore = () => {
  return new ModalStore<{ Modal: ModalComponent, props: ModalProps }>()
}

const globalModals = createModalStore()

function push<T>(Modal: ModalComponent<T>, modals = globalModals) {
  return new Promise<T>((resolve, reject) => {
    const id = modals.create({
      Modal,
      props: {
        resolve: v => {
          modals.remove(id)
          resolve(v)
        },
        reject: e => {
          modals.remove(id)
          reject(e)
        },
      },
    })

    const unsub = modals.subscribe(modals => {
      for (const modal of modals) {
        if (modal.id === id) {
          return
        }
      }

      unsub()
    })
  })
}

const confirm = (message: JSX.Element, modals = globalModals) => {
  return push<boolean>(modal => {
    return (
      <Modal onclose={() => modal.resolve(false)} active style={{ "margin-bottom": "20rem" }}>
        <Modal.Body>{message}</Modal.Body>
        <Modal.Footer>
          <Button color="primary" onclick={() => modal.resolve(true)}>OK</Button>
          <Button color="link" onclick={() => modal.resolve(false)}>Cancel</Button>
        </Modal.Footer>
      </Modal>
    )
  }, modals)
}

const prompt = (message: JSX.Element, modals = globalModals) => {
  return push<string | null>(modal => {
    const [value, setValue] = createSignal("")

    return (
      <Modal onclose={() => modal.resolve(null)} active style={{ "margin-bottom": "20rem" }}>
        <Modal.Body>
          <FormGroup label={message}>
            <Input value={value()} onInput={e => setValue(e.currentTarget.value)} />
          </FormGroup>
        </Modal.Body>
        <Modal.Footer>
          <Button color="primary" onclick={() => modal.resolve(value())}>OK</Button>
          <Button color="link" onclick={() => modal.resolve(null)}>Cancel</Button>
        </Modal.Footer>
      </Modal>
    )
  }, modals)
}

function ModalPortal_(props: { modals?: typeof globalModals }) {
  const notifs = useModals(props.modals ?? globalModals)

  return (
    <div class="modal-portal">
      <For each={notifs()}>
        {({ data: { Modal, props } }) => (
          <Modal {...props} />
        )}
      </For>
    </div>
  )
}

export const ModalPortal = Object.assign(ModalPortal_, {
  modals: globalModals,
  createModalStore,
  push,
  confirm,
  prompt,
})
