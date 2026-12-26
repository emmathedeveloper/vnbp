import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { allWorkflowsStore } from "@/lib/store"
import { Link } from "@tanstack/react-router"
import { useSelector } from "@tanstack/react-store"
import { PlusIcon } from "lucide-react"

export default function Index() {

  const allWorkflows = useSelector(allWorkflowsStore)

  return (
    <div className="size-full flex flex-col">
      <header className='w-full flex items-center justify-between border-b border-b-secondary/20 p-4'>
        <h1 className='text-2xl font-bold'>VNBP</h1>

        <Button className={"cursor-pointer"} render={<Link to='/workflow/new'/>}>
            <PlusIcon />
            New Workflow
        </Button>
      </header>
      
      <section className='w-full overflow-y-auto flex-1'>
        <div className='w-full grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 p-4'>
          {allWorkflows.map(w => (
            <Link key={w.id} to='/workflow/$id' params={{ id: w.id }}>
              <Card>
                <CardContent>
                  <h1 className='text-xl font-bold'>{w.name}</h1>

                  <small>{new Date(w.createdAt).toDateString()}</small>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}