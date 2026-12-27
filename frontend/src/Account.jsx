import { useEffect, useState } from "react";
import { apiFetch } from "./api";
import SideSection from "./components/SideSection";
import UserReviews from "./components/UserReviews";
import { Button, ErrorText, Loading, PageHeader } from "./components/ui";
import { isDemo } from "./session";
import { handleSuccess } from "./Utils";

// A form that saves on its own and shows its own errors.
function SaveForm({ onSave, label, children }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await onSave();
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-sm space-y-5">
      {children}
      <ErrorText>{error}</ErrorText>
      <Button type="submit" small disabled={busy}>{label}</Button>
    </form>
  );
}

const NO_PASSWORDS = { currentPassword: "", newPassword: "" };

export default function Account() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [name, setName] = useState("");
  const [passwords, setPasswords] = useState(NO_PASSWORDS);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchUser() {
      try {
        const data = await apiFetch("/auth/me");
        setProfile(await apiFetch(`/auth/users/${localStorage.getItem("userId")}`));
        setUser(data);
        setName(data.name);
      } catch (error) {
        setError(error.message);
      }
    }
    fetchUser();
  }, []);

  const saveName = async () => {
    const saved = await apiFetch("/auth/me", { method: "PATCH", body: { name: name.trim() } });
    localStorage.setItem("loggedInUser", saved.name);
    setName(saved.name);
    handleSuccess("Name saved");
  };

  const savePassword = async () => {
    await apiFetch("/auth/me/password", { method: "PATCH", body: passwords });
    setPasswords(NO_PASSWORDS);
    handleSuccess("Password changed");
  };

  const typePassword = (e) => setPasswords({ ...passwords, [e.target.name]: e.target.value });

  return (
    <>
      <PageHeader title="Account">
        {user && !isDemo() && <p className="[overflow-wrap:anywhere]">{user.email}</p>}
      </PageHeader>
      <ErrorText className="m-5 sm:m-10">{error}</ErrorText>
      {!user && !error && <Loading label="Loading your account" />}
      {profile && (
        <UserReviews
          user={profile}
          title="Your reviews"
          empty="Written reviews show up here after a finished project, once you've both reviewed each other."
        />
      )}
      {user && (
        <SideSection title="Name" hint="Shown to the people you work with.">
          <SaveForm label="Save name" onSave={saveName}>
            <label className="block">
              <span className="label">Your name</span>
              <input required minLength={4} maxLength={100} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className="field" />
            </label>
          </SaveForm>
        </SideSection>
      )}
      {user && !isDemo() && (
        <SideSection title="Password" hint="Other devices stay logged in until their login runs out.">
          <SaveForm label="Change password" onSave={savePassword}>
            <label className="block">
              <span className="label">Current password</span>
              <input type="password" name="currentPassword" required autoComplete="current-password" value={passwords.currentPassword} onChange={typePassword} className="field" />
            </label>
            <label className="block">
              <span className="label">New password</span>
              <input type="password" name="newPassword" required minLength={8} placeholder="At least 8 characters" autoComplete="new-password" value={passwords.newPassword} onChange={typePassword} className="field" />
            </label>
          </SaveForm>
        </SideSection>
      )}
    </>
  );
}
