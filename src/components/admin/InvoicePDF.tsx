import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import { Booking, Invoice } from "@/types";

const styles = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 10,
    padding: 48,
    color: "#1c1917",
    backgroundColor: "#ffffff",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 32,
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: "#e7e5e4",
  },
  hotelName: {
    fontSize: 20,
    fontFamily: "Helvetica-Bold",
    color: "#14532d",
    letterSpacing: 1,
  },
  hotelTagline: {
    fontSize: 9,
    color: "#78716c",
    marginTop: 3,
  },
  invoiceLabel: {
    fontSize: 22,
    fontFamily: "Helvetica-Bold",
    color: "#14532d",
    textAlign: "right",
  },
  invoiceMeta: {
    fontSize: 9,
    color: "#78716c",
    textAlign: "right",
    marginTop: 4,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: "#78716c",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 8,
  },
  row: {
    flexDirection: "row",
    gap: 24,
  },
  infoBlock: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 9,
    color: "#a8a29e",
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 10,
    color: "#1c1917",
    fontFamily: "Helvetica-Bold",
  },
  table: {
    marginBottom: 24,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#f5f5f4",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 4,
    marginBottom: 4,
  },
  tableHeaderText: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: "#78716c",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f5f5f4",
  },
  tableCell: {
    fontSize: 10,
    color: "#1c1917",
  },
  col1: { flex: 3 },
  col2: { flex: 1, textAlign: "right" },
  totalsBox: {
    marginLeft: "auto",
    width: 260,
    marginBottom: 32,
  },
  totalsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 5,
    paddingHorizontal: 12,
  },
  totalsLabel: {
    fontSize: 10,
    color: "#78716c",
  },
  totalsValue: {
    fontSize: 10,
    color: "#1c1917",
  },
  totalFinalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: "#14532d",
    borderRadius: 6,
    marginTop: 4,
  },
  totalFinalLabel: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    color: "#ffffff",
  },
  totalFinalValue: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    color: "#ffffff",
  },
  footer: {
    marginTop: "auto",
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: "#e7e5e4",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  footerText: {
    fontSize: 9,
    color: "#a8a29e",
  },
});

type Props = {
  invoice: Invoice;
  booking: Booking;
};

export default function InvoicePDF({ invoice, booking }: Props) {
  const menuItems = booking.booking_menus || [];

  const lineItems = [
    {
      label: "Day-out package",
      amount: invoice.package_charge,
    },
    ...menuItems.map((bm) => ({
      label: `Menu: ${bm.menu?.name || "Menu item"}`,
      amount: invoice.menu_charge / (menuItems.length || 1),
    })),
    ...(invoice.extra_charges > 0
      ? [
          {
            label: invoice.extra_charges_note || "Additional charges",
            amount: invoice.extra_charges,
          },
        ]
      : []),
  ];

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.hotelName}>SAN V GARDEN</Text>
            <Text style={styles.hotelTagline}>
              Villa Type Hotel · Day-out Experience
            </Text>
          </View>
          <View>
            <Text style={styles.invoiceLabel}>INVOICE</Text>
            <Text style={styles.invoiceMeta}>
              #{invoice.id.slice(0, 8).toUpperCase()}
            </Text>
            <Text style={styles.invoiceMeta}>
              {new Date(invoice.created_at).toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "long",
                year: "numeric",
              })}
            </Text>
          </View>
        </View>

        {/* Booking info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Booking details</Text>
          <View style={styles.row}>
            <View style={styles.infoBlock}>
              <Text style={styles.infoLabel}>Guest name</Text>
              <Text style={styles.infoValue}>{booking.customer_name}</Text>
            </View>
            <View style={styles.infoBlock}>
              <Text style={styles.infoLabel}>Contact</Text>
              <Text style={styles.infoValue}>{booking.contact_number}</Text>
            </View>
            <View style={styles.infoBlock}>
              <Text style={styles.infoLabel}>Visit date</Text>
              <Text style={styles.infoValue}>
                {new Date(booking.booking_date).toLocaleDateString("en-GB", {
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                })}
              </Text>
            </View>
            <View style={styles.infoBlock}>
              <Text style={styles.infoLabel}>Arrival time</Text>
              <Text style={styles.infoValue}>
                {booking.arrival_time.slice(0, 5)}
              </Text>
            </View>
            <View style={styles.infoBlock}>
              <Text style={styles.infoLabel}>Persons</Text>
              <Text style={styles.infoValue}>{booking.number_of_persons}</Text>
            </View>
          </View>
        </View>

        {/* Line items table */}
        <View style={styles.table}>
          <Text style={styles.sectionTitle}>Charges</Text>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderText, styles.col1]}>
              Description
            </Text>
            <Text style={[styles.tableHeaderText, styles.col2]}>
              Amount (Rs.)
            </Text>
          </View>
          {lineItems.map((item, i) => (
            <View key={i} style={styles.tableRow}>
              <Text style={[styles.tableCell, styles.col1]}>{item.label}</Text>
              <Text style={[styles.tableCell, styles.col2]}>
                {item.amount.toLocaleString()}
              </Text>
            </View>
          ))}
        </View>

        {/* Totals */}
        <View style={styles.totalsBox}>
          <View style={styles.totalsRow}>
            <Text style={styles.totalsLabel}>Package</Text>
            <Text style={styles.totalsValue}>
              Rs. {invoice.package_charge.toLocaleString()}
            </Text>
          </View>
          <View style={styles.totalsRow}>
            <Text style={styles.totalsLabel}>Menu charges</Text>
            <Text style={styles.totalsValue}>
              Rs. {invoice.menu_charge.toLocaleString()}
            </Text>
          </View>
          {invoice.extra_charges > 0 && (
            <View style={styles.totalsRow}>
              <Text style={styles.totalsLabel}>Additional</Text>
              <Text style={styles.totalsValue}>
                Rs. {invoice.extra_charges.toLocaleString()}
              </Text>
            </View>
          )}
          <View style={styles.totalFinalRow}>
            <Text style={styles.totalFinalLabel}>Total</Text>
            <Text style={styles.totalFinalValue}>
              Rs. {invoice.total.toLocaleString()}
            </Text>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Thank you for choosing SAN V GARDEN
          </Text>
          <Text style={styles.footerText}>
            This is a computer generated invoice
          </Text>
        </View>
      </Page>
    </Document>
  );
}
