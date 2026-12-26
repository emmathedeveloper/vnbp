import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useForm } from "@tanstack/react-form"
import type { AnyFieldApi } from '@tanstack/react-form'
import { z } from "zod"
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { createNewWorkflow } from '@/lib/store'

export const Route = createFileRoute('/workflow/new')({
    component: RouteComponent,
})

function RouteComponent() {

    const navigate = useNavigate()

    const form = useForm({
        defaultValues: {
            name: ''
        },
        validators: {
            onChange: z.object({
                name: z.string().min(3, 'Name has to be a minimum of 3 characters')
            })
        },
        onSubmit: ({ value: { name } }) => {
            const { id } = createNewWorkflow(name)
            navigate({ to: '/workflow/$id' , params: { id }})
        }
    })

    return (
        <div className='size-full flex flex-col gap-8 items-center justify-center'>

            <h1 className='text-2xl font-bold'>Create New Workflow</h1>

            <form
                onSubmit={e => {
                    e.preventDefault()
                    e.stopPropagation()
                    form.handleSubmit()
                }}
                className='w-100 flex flex-col gap-2'
            >
                <div>

                    <form.Field
                        name='name'

                        children={(field) => (
                            <>
                                <Input
                                    className='w-full'
                                    placeholder='Workflow Name'
                                    autoFocus
                                    id={field.name}
                                    name={field.name}
                                    value={field.state.value}
                                    onBlur={field.handleBlur}
                                    onChange={(e) => field.handleChange(e.target.value)}
                                />
                                <FieldInfo field={field} />
                            </>
                        )}
                    />
                </div>

                <div className='w-full flex items-center gap-2'>
                    <form.Subscribe
                        selector={(state) => [state.canSubmit, state.isSubmitting]}
                        children={([canSubmit, isSubmitting]) => (
                            <>
                                <Button
                                    disabled={isSubmitting}
                                    className={'flex-1'}
                                    variant={'ghost'}
                                    type='button'
                                    render={<Link to='/' replace />}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type='submit'
                                    disabled={!canSubmit}
                                    className={'flex-1'}
                                >
                                    {isSubmitting ? 'Creating...' : 'Create'}
                                </Button>
                            </>
                        )}
                    />
                </div>
            </form>
        </div>
    )
}

export function FieldInfo({ field }: { field: AnyFieldApi }) {

    return (
        <>
            {field.state.meta.isTouched && !field.state.meta.isValid ? (
                <em className='text-destructive text-xs'>{field.state.meta.errors.map(e => e.message).join(',')}</em>
            ) : null}
            {field.state.meta.isValidating ? 'Validating...' : null}
        </>
    )
}