import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createTravelRequest } from "../../services/travelService";
import { COMMON_CITIES, OTHER_CITY_VALUE } from "../../constants/travelOptions";

const PREFERRED_TIME_SLOTS = [
  "6–9 AM",
  "9 AM–12 PM",
  "12–3 PM",
  "3–6 PM",
  "6–9 PM",
  "9 PM–12 AM",
];

export default function CreateRequest() {
  const navigate = useNavigate();

  // Date constraints
  const today = new Date();
  const maxDate = new Date();
  maxDate.setMonth(maxDate.getMonth() + 6);

  const toDateInput = (d) => d.toISOString().slice(0, 10);

  const [form, setForm] = useState({
    employee_name: "",
    department: "",
    origin: "",
    destination: "",
    startDate: "",
    endDate: "",
    purpose: "",
    preferredOnwardTimeWindow: "",
    preferredReturnTimeWindow: "",
  });

  // City dropdown state
  const [fromCityChoice, setFromCityChoice] = useState("");
  const [fromCityOther, setFromCityOther] = useState("");
  const [toCityChoice, setToCityChoice] = useState("");
  const [toCityOther, setToCityOther] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState(null);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    // Clear field-specific error when user types
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  }

  function validate(form) {
    const e = {};
    if (!form.employee_name?.trim()) e.employee_name = "Employee name is required";
    if (!form.department?.trim()) e.department = "Department is required";
    if (!form.origin?.trim()) e.origin = "From city is required";
    if (!form.destination?.trim()) e.destination = "To city is required";
    if (form.origin && form.destination && form.origin.trim().toLowerCase() === form.destination.trim().toLowerCase()) {
      e.destination = "From and To city cannot be same";
    }
    if (!form.startDate) {
      e.startDate = "Departure date is required";
    } else {
      const dep = new Date(form.startDate);
      const todayStart = new Date(toDateInput(today));
      if (dep < todayStart) {
        e.startDate = "Departure date cannot be in the past";
      } else if (dep > maxDate) {
        e.startDate = "Departure date cannot be more than 6 months from today";
      }
    }
    if (form.startDate && form.endDate) {
      const dep = new Date(form.startDate);
      const ret = new Date(form.endDate);
      if (ret < dep) {
        e.endDate = "Return date cannot be before departure date";
      } else if (ret > maxDate) {
        e.endDate = "Return date cannot be more than 6 months from today";
      }
    }
    if (!form.purpose?.trim()) e.purpose = "Purpose is required";
    return e;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    // Compute effective city values
    const effectiveFromCity = fromCityChoice === OTHER_CITY_VALUE ? fromCityOther : fromCityChoice;
    const effectiveToCity = toCityChoice === OTHER_CITY_VALUE ? toCityOther : toCityChoice;

    // Create payload with effective city values
    const payload = {
      ...form,
      origin: effectiveFromCity,
      destination: effectiveToCity
    };

    const eMap = validate(payload);
    if (Object.keys(eMap).length > 0) {
      setErrors(eMap);
      return;
    }
    setErrors({});

    try {
      setLoading(true);
      await createTravelRequest(payload);
      setSuccess("Travel request submitted!");

      // brief delay then go back to list
      setTimeout(() => navigate("/travel/requests"), 600);
    } catch (err) {
      console.error("Failed to create travel request:", err);
      const backendMsg = err?.response?.data?.detail || "Failed to submit travel request.";
      setError(backendMsg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-semibold mb-6">Create Travel Request</h1>

      {error && (
        <div className="mb-4 rounded-md bg-red-100 px-4 py-3 text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-4 bg-green-100 text-green-700 p-3 rounded">
          {success}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-6 bg-white border p-6 rounded shadow"
      >
        {/* Employee Name */}
        <div>
          <label className="block text-sm font-medium">Employee Name</label>
          <input
            type="text"
            name="employee_name"
            value={form.employee_name}
            onChange={handleChange}
            className={`w-full p-2 border rounded ${errors.employee_name ? 'border-red-500' : ''}`}
            placeholder="e.g. Arvind Kumar"
          />
          {errors.employee_name && (
            <p className="text-xs text-red-600 mt-1">{errors.employee_name}</p>
          )}
        </div>

        {/* Department */}
        <div>
          <label className="block text-sm font-medium">Department</label>
          <input
            type="text"
            name="department"
            value={form.department}
            onChange={handleChange}
            className={`w-full p-2 border rounded ${errors.department ? 'border-red-500' : ''}`}
            placeholder="Finance / HR / Operations"
          />
          {errors.department && (
            <p className="text-xs text-red-600 mt-1">{errors.department}</p>
          )}
        </div>

        {/* Origin & Destination */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium">Origin</label>
            <select
              value={fromCityChoice}
              onChange={(e) => setFromCityChoice(e.target.value)}
              className={`w-full p-2 border rounded ${errors.origin ? 'border-red-500' : ''}`}
            >
              <option value="">Select city</option>
              {COMMON_CITIES.map(city => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
              <option value={OTHER_CITY_VALUE}>Other</option>
            </select>
            {fromCityChoice === OTHER_CITY_VALUE && (
              <input
                type="text"
                value={fromCityOther}
                onChange={(e) => setFromCityOther(e.target.value)}
                className="mt-2 w-full p-2 border rounded"
                placeholder="Enter city name"
              />
            )}
            {errors.origin && (
              <p className="text-xs text-red-600 mt-1">{errors.origin}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium">Destination</label>
            <select
              value={toCityChoice}
              onChange={(e) => setToCityChoice(e.target.value)}
              className={`w-full p-2 border rounded ${errors.destination ? 'border-red-500' : ''}`}
            >
              <option value="">Select city</option>
              {COMMON_CITIES.map(city => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
              <option value={OTHER_CITY_VALUE}>Other</option>
            </select>
            {toCityChoice === OTHER_CITY_VALUE && (
              <input
                type="text"
                value={toCityOther}
                onChange={(e) => setToCityOther(e.target.value)}
                className="mt-2 w-full p-2 border rounded"
                placeholder="Enter city name"
              />
            )}
            {errors.destination && (
              <p className="text-xs text-red-600 mt-1">{errors.destination}</p>
            )}
          </div>
        </div>

        {/* Dates */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium">Start Date</label>
            <input
              type="date"
              name="startDate"
              value={form.startDate}
              onChange={handleChange}
              min={toDateInput(today)}
              max={toDateInput(maxDate)}
              className={`w-full p-2 border rounded ${errors.startDate ? 'border-red-500' : ''}`}
            />
            {errors.startDate && (
              <p className="text-xs text-red-600 mt-1">{errors.startDate}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium">End Date</label>
            <input
              type="date"
              name="endDate"
              value={form.endDate}
              onChange={handleChange}
              min={toDateInput(today)}
              max={toDateInput(maxDate)}
              className={`w-full p-2 border rounded ${errors.endDate ? 'border-red-500' : ''}`}
            />
            {errors.endDate && (
              <p className="text-xs text-red-600 mt-1">{errors.endDate}</p>
            )}
          </div>
        </div>

        {/* Preferred Time Windows */}
        <div className="space-y-4">
          {/* Onward Time Window */}
          <div className="flex flex-col space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Preferred Onward Time Window (optional)
            </label>
            <p className="text-xs text-gray-500">
              Choose one time slot for your preferred onward flight departure.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {PREFERRED_TIME_SLOTS.map((slot) => (
                <label
                  key={slot}
                  className={`flex items-center justify-between border rounded-md px-3 py-2 text-sm cursor-pointer ${
                    form.preferredOnwardTimeWindow === slot
                      ? "border-indigo-500 bg-indigo-50"
                      : "border-gray-200 bg-white"
                  }`}
                >
                  <span className="text-gray-800">{slot}</span>
                  <input
                    type="radio"
                    className="ml-2"
                    name="preferredOnwardTimeWindow"
                    value={slot}
                    checked={form.preferredOnwardTimeWindow === slot}
                    onChange={(e) =>
                      setForm({ ...form, preferredOnwardTimeWindow: e.target.value })
                    }
                  />
                </label>
              ))}
            </div>

            {/* Small clear button */}
            {form.preferredOnwardTimeWindow && (
              <button
                type="button"
                className="self-start mt-1 text-xs text-gray-500 underline"
                onClick={() => setForm({ ...form, preferredOnwardTimeWindow: "" })}
              >
                Clear onward time
              </button>
            )}
          </div>

          {/* Return Time Window */}
          <div className="flex flex-col space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Preferred Return Time Window (optional)
            </label>
            <p className="text-xs text-gray-500">
              Choose one time slot for your preferred return flight departure.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {PREFERRED_TIME_SLOTS.map((slot) => (
                <label
                  key={slot}
                  className={`flex items-center justify-between border rounded-md px-3 py-2 text-sm cursor-pointer ${
                    form.preferredReturnTimeWindow === slot
                      ? "border-indigo-500 bg-indigo-50"
                      : "border-gray-200 bg-white"
                  }`}
                >
                  <span className="text-gray-800">{slot}</span>
                  <input
                    type="radio"
                    className="ml-2"
                    name="preferredReturnTimeWindow"
                    value={slot}
                    checked={form.preferredReturnTimeWindow === slot}
                    onChange={(e) =>
                      setForm({ ...form, preferredReturnTimeWindow: e.target.value })
                    }
                  />
                </label>
              ))}
            </div>

            {/* Small clear button */}
            {form.preferredReturnTimeWindow && (
              <button
                type="button"
                className="self-start mt-1 text-xs text-gray-500 underline"
                onClick={() => setForm({ ...form, preferredReturnTimeWindow: "" })}
              >
                Clear return time
              </button>
            )}
          </div>
        </div>

        {/* Purpose */}
        <div>
          <label className="block text-sm font-medium">Purpose</label>
          <textarea
            name="purpose"
            value={form.purpose}
            onChange={handleChange}
            className={`w-full p-2 border rounded ${errors.purpose ? 'border-red-500' : ''}`}
            rows={3}
            placeholder="Reason for travel"
          />
          {errors.purpose && (
            <p className="text-xs text-red-600 mt-1">{errors.purpose}</p>
          )}
        </div>

        {/* Buttons */}
        <div className="flex justify-end gap-3">
          <button
            type="button"
            className="border px-4 py-2 rounded"
            onClick={() => navigate("/travel/requests")}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="bg-indigo-600 text-white px-4 py-2 rounded"
            disabled={loading}
          >
            {loading ? "Submitting..." : "Submit Request"}
          </button>
        </div>
      </form>
    </div>
  );
}
