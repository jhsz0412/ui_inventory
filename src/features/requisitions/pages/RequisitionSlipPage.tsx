import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { getRequisitionSlip } from "@/features/requisitions/api/requisition-api";
import { formatQuantity } from "@/features/planning/shared/utils/format";
import type { SlipSigner } from "@/features/requisitions/types/requisition";
import "./requisition-slip.css";

const dateFormat = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium" });

function Signatures({ signers }: { signers: (SlipSigner | null)[] }) {
  return <table className="ris-signatures">
    <thead><tr><th aria-label="Signatory details" />{["Requested by", "Approved by", "Issued by", "Received by"].map(label =>
      <th key={label} scope="col">{label}:</th>)}</tr></thead>
    <tbody>{(["Signature", "Printed Name", "Designation", "Date"] as const).map(field =>
      <tr key={field}><th scope="row">{field}</th>{signers.map((person, col) => {
          let value;
          if (field === "Signature") value = person?.signature && <img alt={`Signature of ${person.name ?? "signatory"}`} src={person.signature} />;
          if (field === "Printed Name") value = person?.name;
          if (field === "Designation") value = person?.designation;
          if (field === "Date" && person?.date) {
            const utc = /(?:Z|[+-]\d{2}:\d{2})$/i.test(person.date) ? person.date : person.date + "Z";
            value = dateFormat.format(new Date(utc));
          }
          return <td key={col}>{value}</td>;
        })}</tr>)}</tbody>
  </table>;
}

export default function RequisitionSlipPage() {
  const { requisitionId = "" } = useParams();
  const query = useQuery({ queryKey: ["requisitions", requisitionId, "slip"],
    queryFn: () => getRequisitionSlip(requisitionId), retry: false, gcTime: 0, refetchOnWindowFocus: false });
  const paper = useRef<HTMLElement>(null);
  const [printError, setPrintError] = useState("");
  const [preparing, setPreparing] = useState(false);
  async function print() {
    setPreparing(true);
    setPrintError("");
    try {
      await Promise.all(Array.from(paper.current?.querySelectorAll("img") ?? [], image => image.decode()));
      window.print();
    } catch {
      setPrintError("A signature could not be loaded. Refresh the slip and try again.");
    } finally {
      setPreparing(false);
    }
  }
  const slip = query.data;
  return <main className="ris-preview">
    <nav className="ris-actions">
      <Link to={`/requisitions/${requisitionId}`}>Back to requisition</Link>
      {slip && <Button disabled={preparing} onClick={() => void print()}>Print slip</Button>}
    </nav>
    {query.isPending && <p role="status">Loading requisition slip…</p>}
    {query.isError && <p role="alert">Unable to load this requisition slip. <button onClick={() => void query.refetch()}>Try again</button></p>}
    {printError && <p role="alert">{printError}</p>}
    {slip && <article ref={paper} className="ris-paper">
      <h1>Requisition and Issue Slip</h1>
      <div className="ris-entity"><span>Entity Name: <strong>Quezon City Government</strong></span><span>Fund Cluster: __________</span></div>
      <table className="ris-identifiers"><tbody>
        <tr><td>Division:</td><td>Responsibility Center Code:</td></tr>
        <tr><td>Office: <strong>{slip.office}</strong></td><td>RIS No.: <strong>{slip.requisitionNumber}</strong></td></tr>
      </tbody></table>
      <table className="ris-items"><colgroup>{[9,6,28,8,6,6,9,9,19].map((w,i) =>
        <col key={i} style={{ width: w + "%" }} />)}</colgroup><thead>
        <tr><th colSpan={4}>Requisition</th><th colSpan={2}>Stock Available?</th><th colSpan={3}>Issue</th></tr>
        <tr>{["Stock No.", "Unit", "Description", "Req. Qty", "Yes", "No", "Issue Qty", "Balance", "Remarks"].map(label =>
          <th scope="col" key={label}>{label}</th>)}</tr>
      </thead><tbody>{slip.items.map((item, i) =>
        <tr key={i}><td>{item.stockNumber}</td><td>{item.unit}</td><td>{item.description}</td><td>{formatQuantity(item.requested)}</td>
          <td>{item.available === true && "✓"}</td><td>{item.available === false && "✓"}</td><td>{formatQuantity(item.issued)}</td>
          <td>{formatQuantity(item.balance)}</td><td>{item.remarks}</td></tr>)}</tbody></table>
      <div className="ris-purpose"><strong>Purpose:</strong> {slip.purpose}</div>
      {/* The API orders receipt signers oldest first. The RIS has one receiver column. */}
      <Signatures signers={[slip.requestedBy, slip.approvedBy, slip.issuedBy, slip.receivedBy.at(-1) ?? null]} />
    </article>}
  </main>;
}
