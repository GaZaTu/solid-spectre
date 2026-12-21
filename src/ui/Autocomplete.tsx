// css
import "./Autocomplete.css"
// js
import { createOptions as _createOptions, createSelect } from "@gazatu/solid-select"
import { ComponentProps, For, JSX, JSXElement, Show, createEffect, createMemo, createRenderEffect, createSignal, createUniqueId, mergeProps, on, splitProps, useContext } from "solid-js"
import { classnames } from "../util/classnames"
import { createHTMLMemoHook } from "../util/createHTMLMemoHook"
import { A } from "./A"
import { Button } from "./Button"
import { Chip } from "./Chip"
import { FormContext } from "./Form.Context"
import { FormGroupContext } from "./Form.Group.Context"
import { Input } from "./Input"
import { Menu } from "./Menu"

interface CreateOptionsConfig {
  key?: string
  filterable?: boolean
  createable?: boolean | ((inputValue: string) => any)
  disable?: (value: any) => boolean
}

interface Option {
  label: JSXElement
  value: any
  disabled: boolean
}

const createOptions = (values: any[] | ((inputValue: string) => any[]), config: CreateOptionsConfig) => {
  const options = _createOptions(values, config)
  return options as {
    options: (inputValue: string) => Option[]
    optionToValue: (option: Option) => any
    isOptionDisabled: (option: Option) => boolean
    format: (item: any, type: "option" | "value") => any
  }
}

interface CreateSelectPropsBase<V, O> {
  options: O[] | ((inputValue: string) => O[])
  disabled?: boolean
  optionToValue?: (option: O) => V
  isOptionDisabled?: (option: O) => boolean
  format: <T extends "option" | "value", I = T extends "option" ? O : V>(item: I, type: T) => JSX.Element
}

interface CreateSelectPropsSingle<V, O> extends CreateSelectPropsBase<V, O> {
  multiple?: false
  value?: V
  onChange?: (value: V) => void
}

interface CreateSelectPropsMultiple<V, O> extends CreateSelectPropsBase<V, O> {
  multiple: true
  value?: V[]
  onChange?: (value: V[]) => void
}

type CreateSelectProps<V, O> = CreateSelectPropsSingle<V, O> | CreateSelectPropsMultiple<V, O>

type Props<V, O> = CreateSelectProps<V, O> & {
  name?: string
  placeholder?: string
  hasError?: boolean
  readOnly?: boolean
  disabled?: boolean
  loading?: boolean
  onFocus?: (event: FocusEvent) => void
  onBlur?: (event: FocusEvent) => void
}

const createProps = createHTMLMemoHook((props: Props<any, any>) => {
  return {
    get class() {
      return classnames({
        "form-autocomplete": true,
      })
    },
  }
})

function Autocomplete_<V, O>(props: Props<V, O> & Omit<ComponentProps<"div">, "onChange" | "onFocus" | "onBlur">) {
  const [_props] = createProps(props, {
    format: v => JSON.stringify(v),
  })

  const [inputProps, selectProps, containerProps] = splitProps(_props, [
    "placeholder",
    "hasError",
    "readOnly",
  ], [
    "options",
    "disabled",
    "loading",
    "multiple",
    "optionToValue",
    "isOptionDisabled",
    "value",
    "onchange",
    "onChange",
    "onfocus",
    "onFocus",
    "onblur",
    "onBlur",
    "format",
  ])

  const form = useContext(FormContext)

  const formGroup = useContext(FormGroupContext)
  createRenderEffect(() => {
    formGroup.setInputId(containerProps.id)
    formGroup.setInputName(containerProps.name)
  })

  const [focused, setFocused] = createSignal(false)

  const value = createMemo(() => {
    if (selectProps.value !== undefined) {
      return selectProps.value
    }

    if (!containerProps.name) {
      return undefined
    }

    const value = form.getValue(containerProps.name) ?? (selectProps.multiple ? [] : "")
    return value
  })

  const handleChange: (typeof selectProps)["onChange"] = (v: any) => {
    (selectProps.onChange as any)?.(v)

    if (!containerProps.name) {
      return
    }

    form.setValue(containerProps.name, v)
  }

  const handleFocus: (typeof selectProps)["onFocus"] = ev => {
    (selectProps.onFocus as any)?.(ev)

    if (ev.cancelBubble) {
      return
    }

    setFocused(true)
  }

  const handleBlur: (typeof selectProps)["onBlur"] = ev => {
    (selectProps.onBlur as any)?.(ev)

    if (ev.cancelBubble) {
      return
    }

    setFocused(false)

    if (!containerProps.name) {
      return
    }

    form.setTouched(containerProps.name, true)
  }

  const selectPropsForReal = mergeProps(selectProps, {
    onChange: handleChange,
    onFocus: handleFocus,
    onBlur: handleBlur,
    get disabled() {
      return inputProps.readOnly ?? selectProps.disabled
    },
  })
  const select = createSelect(selectPropsForReal)

  createEffect(
    on(value, v => v !== undefined && select.setValue(v))
  )

  const options = createMemo(() => {
    const options = select.options
      ?.filter((o: any) => {
        if (!o) {
          return false
        }

        if (Array.isArray(o.label)) {
          // return select.
        }

        return true
      })

    if (!options?.length) {
      return undefined
    }

    return options
  })

  const createChip = (value: any, onremove: () => void) => {
    return (
      <Chip>
        {selectProps.format?.(value, "value")}
        <Show when={!select.disabled}>
          <Button type="button" clear onclick={onremove} />
        </Show>
      </Chip>
    )
  }

  const menuId = createUniqueId()

  return (
    <div {...containerProps} ref={select.containerRef}>
      <div class={`form-autocomplete-input form-input ${selectProps.disabled ? "disabled" : ""} ${focused() ? "is-focused" : ""}`}>
        <Show when={select.hasValue}>
          <Show when={select.multiple}>
            <For each={select.value}>
              {(part, index) => createChip(part, () => select.setValue([...select.value.slice(0, index()), ...select.value.slice(index() + 1)]))}
            </For>
          </Show>

          <Show when={!select.multiple}>
            {createChip(select.value, () => select.setValue(undefined))}
          </Show>
        </Show>

        <Input {...inputProps} type="text" ref={select.inputRef} value={select.inputValue} loading={selectProps.loading} placeholder={!select.hasValue ? (inputProps.placeholder || formGroup.labelAsString()) : ""}
          role="combobox"
          aria-controls={menuId}
          aria-autocomplete="list"
          aria-expanded={select.isOpen && !select.disabled}
          aria-activedescendant={`${menuId}-${options()?.findIndex((o: any) => select.isOptionFocused(o))}`}
        />
      </div>

      <Show when={select.isOpen && !select.disabled}>
        <Menu ref={select.listRef} id={menuId} style={{ "max-height": "33vh", "overflow-y": "auto" }} role="listbox">
          <Show when={!selectProps.loading} fallback={<Menu.Item>Loading...</Menu.Item>}>
            <For each={options()} fallback={<Menu.Item>Nothing here</Menu.Item>}>
              {(option, index) => (
                <Option id={`${menuId}-${index()}`} focused={select.isOptionFocused(option)} disabled={select.isOptionDisabled(option)} onclick={() => select.pickOption(option)}>
                  {selectProps.format?.(option, "option")}
                </Option>
              )}
            </For>
          </Show>
        </Menu>
      </Show>
    </div>
  )
}

export const Autocomplete = Object.assign(Autocomplete_, {
  createOptions,
})

type OptionProps = {
  focused?: boolean
  disabled?: boolean
  onclick?: () => void
  children?: JSX.Element
}

const Option = (props: OptionProps & ComponentProps<typeof Menu.Item>) => {
  const [fml] = splitProps(props, ["children"])

  const scrollIntoViewOnFocus = (element: HTMLElement) => {
    createEffect(() => {
      if (props.focused) {
        element.scrollIntoView({ block: "nearest" })
      }
    })
  }

  return (
    <Menu.Item {...props} ref={scrollIntoViewOnFocus} role="option">
      <A href="#">
        {fml.children}
      </A>
    </Menu.Item>
  )
}
