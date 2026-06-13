export type BookingStatus = 'pending' | 'confirmed' | 'invoiced' | 'cancelled'

export type Menu = {
  id: string
  name: string
  description: string | null
  price: number
  available: boolean
  created_at: string
}

export type BookingMenu = {
  id: string
  booking_id: string
  menu_id: string
  quantity: number
  menu?: Menu
}

export type Booking = {
  id: string
  booking_id: string  
  customer_name: string
  contact_number: string
  booking_date: string
  arrival_time: string
  number_of_persons: number
  status: BookingStatus
  notes: string | null
  created_at: string
  booking_menus?: BookingMenu[]
}

export type Invoice = {
  id: string
  booking_id: string
  package_charge: number
  menu_charge: number
  extra_charges: number
  extra_charges_note: string | null
  total: number
  sent_at: string | null
  created_at: string
  booking?: Booking
}

export type Event = {
  id: string
  title: string
  description: string | null
  event_date: string
  event_time: string | null
  ticket_price: number
  capacity: number | null
  image_url: string | null
  created_at: string
}

export type EventTicket = {
  id: string
  event_id: string
  buyer_name: string
  contact_number: string
  email: string | null
  quantity: number
  purchased_at: string
}

export type Feedback = {
  id: string
  customer_name: string
  message: string
  rating: number | null
  approved: boolean
  submitted_at: string
}