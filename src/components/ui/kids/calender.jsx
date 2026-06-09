import React from "react";

export default function Calender() {
  return (
    <div className="bg-gray-50 p-5 rounded-xl w-full">
      <table className="w-full table-fixed border border-gray-300 rounded-2xl border-separate border-spacing-0 overflow-hidden">
        <thead className="w-full">
          <tr className="text-center">
            <th className="border border-gray-300 py-3 font-medium text-gray-700">
              Monday
            </th>
            <th className="border border-gray-300 py-3 font-medium text-gray-700">
              <span className="bg-kids-primary text-white py-1 px-5 rounded-full">
                Tuesday
              </span>
            </th>
            <th className="border border-gray-300 py-3 font-medium text-gray-700">
              Wednesday
            </th>
            <th className="border border-gray-300 py-3 font-medium text-gray-700">
              Thursday
            </th>
            <th className="border border-gray-300 py-3 font-medium text-gray-700">
              Friday
            </th>
            <th className="border border-gray-300 py-3 font-medium text-gray-700">
              Saturday
            </th>
            <th className="border border-gray-300 py-3 font-medium text-gray-700">
              Sunday
            </th>
          </tr>
        </thead>
        <tbody>
          <tr className="text-center">
            <td className="border border-gray-300 py-3"></td>
            <td className="border border-gray-300 py-3 px-4">
              <div className="text-white bg-kids-secondary py-1 px-4 rounded-xl text-left">
                <p className="text-sm">12:00</p>
                <p className="-mt-1 text-xs">English Language</p>
              </div>
            </td>
            <td className="border border-gray-300 py-3 px-4">
              <div className="text-white bg-kids-tertiary py-1 px-4 rounded-xl text-left">
                <p className="text-sm">12:00</p>
                <p className="-mt-1 text-xs">History</p>
              </div>
            </td>
            <td className="border border-gray-300 py-3"></td>
            <td className="border border-gray-300 py-3"></td>
            <td className="border border-gray-300 py-3"></td>
            <td className="border border-gray-300 py-3"></td>
          </tr>
          <tr className="text-center">
            <td className="border border-gray-300 py-3"></td>
            <td className="border border-gray-300 py-3"></td>
            <td className="border border-gray-300 py-3"></td>
            <td className="border border-gray-300 py-3"></td>
            <td className="border border-gray-300 py-3 px-4">
              <div className="text-white bg-kids-secondary py-1 px-4 rounded-xl text-left">
                <p className="text-sm">12:00</p>
                <p className="-mt-1 text-xs">English Language</p>
              </div>
            </td>
            <td className="border border-gray-300 py-3"></td>
            <td className="border border-gray-300 py-3"></td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
