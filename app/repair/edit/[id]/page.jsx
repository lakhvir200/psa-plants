export default function RepairEditPage({ params }) {
  const { id } = params;
  console.log(params)

  return (
    <div>
      <EditRepairForm id={id} />
    </div>
  );
}
