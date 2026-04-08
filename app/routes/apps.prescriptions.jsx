import "../assets/style.css";
import { requireLoggedInCustomer } from "../utils/requireCustomer";

export async function loader({ request }) {
  const { customer, liquid } = await requireLoggedInCustomer(request);

  if (!customer) {
    return liquid(`
      <div class="rx-auth-required">
        <div class="rx-card">
          <div class="rx-icon">🔒</div>
          <h2>Login Required</h2>
          <p>Please log in to access the prescription portal.</p>
          <a href="{{ routes.storefront_login_url }}" class="button inline-block">Log In to Your Account</a>
        </div>
      </div>

      <style>
      .inline-block{ display: inline-block !important;}
        .rx-auth-required {
          max-width: 500px;
          margin: 60px auto;
          padding: 20px;
        }
        .rx-card {
          background: white;
          padding: 40px;
          border-radius: 12px;
          box-shadow: 0 4px 6px rgba(0,0,0,0.1);
          text-align: center;
        }
        .rx-icon {
          font-size: 48px;
          margin-bottom: 20px;
        }
        .rx-card h2 {
          margin: 0 0 10px;
          color: #1f2937;
        }
        .rx-card p {
          color: #6b7280;
          margin-bottom: 30px;
        }
      </style>
    `);
  }

  if (!customer.tags.includes("doctor") && !customer.tags.includes("patient")) {
    return liquid(`
      <div class="rx-auth-required">
        <div class="rx-card">
          <div class="rx-icon">🚫</div>
          <h2>Access Denied</h2>
          <p>You do not have the necessary permissions to access the prescription dashboard.</p>
          <a href="/apps/prescriptions" class="button inline-block">Return to Prescriptions</a>
        </div>
      </div>
      <style>
      .inline-block{ display: inline-block !important;}
        .rx-auth-required {
          max-width: 500px;
          margin: 60px auto;
          padding: 20px;
        }
        .rx-card {
          background: white;
          padding: 40px;
          border-radius: 12px;
          box-shadow: 0 4px 6px rgba(0,0,0,0.1);
          text-align: center;
        }
        .rx-icon {
          font-size: 48px;
          margin-bottom: 20px;
        }
        .rx-card h2 {
          margin: 0 0 10px;
          color: #1f2937;
        }
        .rx-card p {
          color: #6b7280;
          margin-bottom: 30px;
        }
        .btn-primary {
          display: inline-block;
          padding: 12px 32px;
          background: #5c6ac4;
          color: white;
          text-decoration: none;
          border-radius: 6px;
          font-weight: 500;

          transition: background 0.2s;
        }
        .btn-primary:hover {
          background: #4a5bb0;
        }
      </style>
    `);
  }

  return liquid(`
    <style>
      .container {
        max-width: 1280px;
        padding: 60px 16px;
        margin-inline: auto;
      }
    </style>
    <div class="rx-welcome container mx-auto">
      <div class="rx-card">
        <h2>Welcome back, ${customer.firstName && customer.firstName}!</h2>
        <p>Your prescription portal is ready.</p>
        <a href="/apps/prescriptions/dashboard" class="btn-primary">Go to Dashboard</a>
      </div>
    </div>
  `);
}
