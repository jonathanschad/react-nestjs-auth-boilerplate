import { Checkbox, SelectField, TextField } from '@boilerplate/ui/form/fieldComponents';
import { createFormHook, createFormHookContexts } from '@tanstack/react-form';

export const { fieldContext, useFieldContext, formContext, useFormContext } = createFormHookContexts();

export const { useAppForm } = createFormHook({
    fieldComponents: {
        TextField,
        Checkbox,
        SelectField,
    },
    formComponents: {},
    fieldContext,
    formContext,
});
