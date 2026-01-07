"use client"

import { useState } from "react"
import { Calendar, MoreHorizontal, Edit, Trash2 } from "lucide-react"

import { Button } from "@/core/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/core/ui/dropdown-menu"

import { EditPaymentDialog } from "@/modules/payments/components/edit-payment-dialog"
import { DeletePaymentDialog } from "@/modules/payments/components/delete-payment-dialog"

import { packageNames } from "@/shared/constants/packages"
import { formatCurrency, formatPaymentDate } from "@/shared/utils/format"

import { getFullClientPaymentsAction } from "@/modules/clients/actions/get-full-history"

interface PaymentsListProps {
  clientId: string
  payments: {
    id: string
    date: Date
    amount: number
    method: string
    packageId: string
    packageType: string
    notes: string | null
  }[]
}

export function PaymentsList({ clientId, payments: initialPayments, hasMore = false }: PaymentsListProps & { hasMore?: boolean }) {
  const [payments, setPayments] = useState(initialPayments)
  const [selectedPayment, setSelectedPayment] = useState<typeof initialPayments[0] | null>(null)
  const [openEditPayment, setOpenEditPayment] = useState(false)
  const [openDeletePayment, setOpenDeletePayment] = useState(false)

  const [isExpanded, setIsExpanded] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)

  const onEditPaymentClick = (payment: typeof initialPayments[0]) => {
    setSelectedPayment(payment)
    setOpenEditPayment(true)
  }

  const handleShowAll = async () => {
    setIsLoadingMore(true)
    try {
      const fullPayments = await getFullClientPaymentsAction(clientId)
      setPayments(fullPayments)
      setIsExpanded(true)
    } catch (error) {
      console.error("Failed to load full payments", error)
    } finally {
      setIsLoadingMore(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Historial de pagos</CardTitle>
        <CardDescription>Todos los pagos realizados por el cliente</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="p-4">Fecha</TableHead>
              <TableHead>Monto</TableHead>
              <TableHead>Método</TableHead>
              <TableHead>Paquete relacionado</TableHead>
              <TableHead>Notas</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {payments.map((payment) => (
              <TableRow key={payment.id}>
                <TableCell>
                  <div className="flex items-center gap-2 p-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    {formatPaymentDate(payment.date)}
                  </div>
                </TableCell>
                <TableCell className="font-semibold text-green-600 dark:text-green-400">
                  {formatCurrency(payment.amount)}
                </TableCell>
                <TableCell>{payment.method}</TableCell>
                <TableCell>{packageNames[payment.packageType] || payment.packageType}</TableCell>
                <TableCell className="text-muted-foreground">{payment.notes || "—"}</TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="h-8 w-8 p-0">
                        <span className="sr-only">Abrir menú</span>
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                      <DropdownMenuItem
                        onClick={() => onEditPaymentClick(payment)}
                      >
                        <Edit className="mr-2 h-4 w-4" />
                        Editar pago
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onClick={() => {
                          setSelectedPayment(payment)
                          setOpenDeletePayment(true)
                        }}
                      >
                        <Trash2 className="mr-2 h-4 w-4 text-destructive" />
                        Eliminar pago
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
            {payments.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  No hay pagos registrados
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        {!isExpanded && hasMore && (
          <div className="flex justify-center pt-2">
            <Button variant="outline" onClick={handleShowAll} disabled={isLoadingMore}>
              {isLoadingMore ? "Cargando..." : "Mostrar todo el historial"}
            </Button>
          </div>
        )}

        <EditPaymentDialog
          payment={selectedPayment}
          clientId={clientId}
          open={openEditPayment}
          onOpenChange={setOpenEditPayment}
        />

        <DeletePaymentDialog
          paymentId={selectedPayment?.id}
          clientId={clientId}
          open={openDeletePayment}
          onOpenChange={setOpenDeletePayment}
        />
      </CardContent>
    </Card>
  )
}
