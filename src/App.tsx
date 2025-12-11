import { Header } from "./components/layout/Header";
import { Sidebar } from "./components/layout/Sidebar";
import { EditorPane } from "./components/layout/EditorPane";
import { ActionBar } from "./components/layout/ActionBar";
import { ToastContainer } from "./components/ui/Toast";

function App() {
  return (
    <div className="h-screen flex flex-col bg-transparent">
      <Header />
      <div className="flex-1 flex overflow-hidden">
        <Sidebar />
        <EditorPane />
      </div>
      <ActionBar />
      <ToastContainer />
    </div>
  );
}

export default App;
