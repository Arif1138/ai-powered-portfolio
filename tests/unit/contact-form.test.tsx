import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ContactForm } from "@/components/contact/ContactForm";
import { getDictionary } from "@/lib/i18n";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("ContactForm Bilingual UI & Interaction States", () => {
  it("renders disabled unconfigured notice cleanly while keeping direct email fallback visible", () => {
    const dict = getDictionary("en");
    render(<ContactForm locale="en" dict={dict} isConfigured={false} />);

    expect(screen.getByText("Email Delivery Not Configured Yet")).toBeInTheDocument();
    expect(screen.getByTestId("contact-submit-button")).toHaveTextContent(
      /unconfigured/i
    );
    expect(screen.getByText(dict.contactPage.privacyNoticeTitle)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "ariferdemtasgin@gmail.com" })
    ).toHaveAttribute("href", "mailto:ariferdemtasgin@gmail.com");
  });

  it("supports all fields in Turkish, enforces client validation, prevents double submit, and shows success state", async () => {
    const dict = getDictionary("tr");
    let resolveFetch!: (val: Response) => void;
    const fetchMock = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        })
    );
    vi.stubGlobal("fetch", fetchMock);

    render(<ContactForm locale="tr" dict={dict} isConfigured isSandboxSender />);
    expect(screen.getByRole("note")).toHaveTextContent("onboarding@resend.dev");

    const nameInput = screen.getByLabelText(dict.contactPage.nameLabel);
    const emailInput = screen.getByLabelText(dict.contactPage.emailLabel);
    const companyInput = screen.getByLabelText(dict.contactPage.companyLabel);
    const subjectSelect = screen.getByLabelText(dict.contactPage.subjectLabel);
    const messageInput = screen.getByLabelText(dict.contactPage.messageLabel);
    const submitBtn = screen.getByTestId("contact-submit-button");

    expect(subjectSelect.querySelectorAll("option")).toHaveLength(4);

    // Trigger client validation error with too-short message
    fireEvent.change(nameInput, { target: { value: "Deniz Kaya" } });
    fireEvent.change(emailInput, { target: { value: "deniz@firma.com" } });
    fireEvent.change(messageInput, { target: { value: "Kısa" } });
    fireEvent.submit(submitBtn.closest("form")!);

    expect(screen.getByRole("alert")).toHaveTextContent(
      dict.contactPage.validationErrorMessage
    );
    expect(fetchMock).not.toHaveBeenCalled();

    // Fill valid payload and double-submit while loading
    fireEvent.change(companyInput, { target: { value: "Örnek Teknoloji" } });
    fireEvent.change(subjectSelect, { target: { value: "collaboration" } });
    fireEvent.change(messageInput, {
      target: {
        value:
          "Merhaba Arif, açık kaynak proje iş birliği için seninle iletişime geçiyoruz.",
      },
    });

    fireEvent.click(submitBtn);
    expect(submitBtn).toHaveTextContent(dict.contactPage.sendingLabel);
    fireEvent.click(submitBtn);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    resolveFetch(new Response(JSON.stringify({ ok: true }), { status: 200 }));

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(
        dict.contactPage.successMessage
      );
    });
    expect(nameInput).toHaveValue("");
    expect(emailInput).toHaveValue("");
    expect(messageInput).toHaveValue("");
  });

  it("displays accessible server error and clickable direct email fallback when provider fails", async () => {
    const dict = getDictionary("en");
    const fetchMock = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            code: "DELIVERY_FAILED",
            message: "Provider failed cleanly.",
          }),
          { status: 502 }
        )
    );
    vi.stubGlobal("fetch", fetchMock);

    render(<ContactForm locale="en" dict={dict} isConfigured />);

    fireEvent.change(screen.getByLabelText(dict.contactPage.nameLabel), {
      target: { value: "Linus Torvalds" },
    });
    fireEvent.change(screen.getByLabelText(dict.contactPage.emailLabel), {
      target: { value: "linus@example.com" },
    });
    fireEvent.change(screen.getByLabelText(dict.contactPage.messageLabel), {
      target: {
        value: "Interested in discussing kernel and systems engineering internships.",
      },
    });

    fireEvent.click(screen.getByTestId("contact-submit-button"));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Provider failed cleanly.");
    });
    expect(
      screen.getAllByRole("link", { name: "ariferdemtasgin@gmail.com" }).length
    ).toBeGreaterThanOrEqual(1);
  });
});
