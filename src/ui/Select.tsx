// css
import "../css/input-select.css"
import "./Select.css"
// js
import { ComponentProps, createContext, createMemo, createRenderEffect, splitProps, useContext } from "solid-js"
import { classnames } from "../util/classnames"
import { createHTMLMemoHook } from "../util/createHTMLMemoHook"
import { ThemeSize } from "../util/theming"
import { FormGroupContext } from "./Form.Group.Context"
import { FormContext } from "./Form.Context"

export const SelectContext = createContext({
  getSelectedOption: () => undefined as string | undefined,
})

type OptionProps = {
}

const createOptionProps = createHTMLMemoHook((props: OptionProps) => {
  return {}
})

function Option(props: OptionProps & ComponentProps<"option">) {
  const [fml] = splitProps(props, ["children"])
  const [_props] = createOptionProps(props)

  const select = useContext(SelectContext)

  const value = createMemo(() => {
    return _props.value ?? String(fml.children)
  })

  return (
    <option {..._props} selected={value() === select.getSelectedOption()}>
      {fml.children}
    </option>
  )
}

type Props = {
  size?: ThemeSize
  hasError?: boolean

  id?: string
}

const createProps = createHTMLMemoHook((props: Props) => {
  const generatedId = Math.random().toString(36).substr(2, 10)

  return {
    get id() {
      return props.id ?? generatedId
    },
    get class() {
      return classnames({
        "form-select": true,
        [`select-${props.size}`]: !!props.size,
        "is-error": props.hasError,
      })
    },
  }
})

function Select_(props: Props & ComponentProps<"select">) {
  const [fml] = splitProps(props, ["children", "onselect"])
  const [_props] = createProps(props)

  const form = useContext(FormContext)

  const formGroup = useContext(FormGroupContext)
  createRenderEffect(() => {
    if (_props.id) {
      formGroup.setInputId(_props.id)
    }
    if (_props.name) {
      formGroup.setInputName(_props.name)
    }
  })

  const selected = createMemo(() => {
    if (_props.value !== undefined) {
      return String(_props.value)
    }

    if (!_props.name) {
      return undefined
    }

    const selected = form.getValue(_props.name) ?? ""
    return selected
  })

  const handleSelect = (option: any) => {
    void (fml.onselect as any)?.(option)

    if (!_props.name) {
      return
    }

    form.setValue(_props.name, option)
  }

  const context = {
    getSelectedOption: selected,
  }

  return (
    <SelectContext.Provider value={context}>
      <select {..._props} onselect={ev => handleSelect(ev.currentTarget.value)}>
        {fml.children}
      </select>
    </SelectContext.Provider>
  )
}

export const Select = Object.assign(Select_, {
  createProps,
  Option,
})
