
import { ThemeToggle } from "./ThemeToggle";
import { Button } from "@/components/ui/button";
import { History } from "lucide-react";
import { Link } from "react-router-dom";

const NavBar = () => {
  return (
    <div className="flex items-center justify-between border-b border-border bg-background px-4 py-2">
      <div className="flex items-center space-x-4">
        <Link to="/">
          <h1 className="text-lg font-medium text-primary">DreamLayer AI</h1>
        </Link>
        <Link to="/runs">
          <Button variant="ghost" size="sm" className="flex items-center space-x-2">
            <History className="h-4 w-4" />
            <span>Runs</span>
          </Button>
        </Link>
      </div>
      <ThemeToggle />
    </div>
  );
};

export default NavBar;
