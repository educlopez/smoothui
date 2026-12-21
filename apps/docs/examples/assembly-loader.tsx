import AssemblyLoader from "@repo/smoothui/components/assembly-loader";

const messages = [
  "Assembling ideas…",
  "Building connections…",
  "Constructing your answer…",
];
export default function AssemblyLoaderDemo() {
  return <AssemblyLoader messages={messages} />;
}
