# Merchant Management and UI Refinement Plan

## 1. UI Updates
- **src/App.tsx**: 
    - Rename "Get Started" and "Get Started for Free" to "Merchant Registration".
    - Update mobile menu button text to "Merchant Registration".
- **src/components/public/PublicFeedback.tsx**:
    - Update language support description to only mention Amharic and English.
    - Update feedback textarea placeholder to remove Oromifa/Oromo.

## 2. Admin Deletion Feature
- **src/components/dashboard/AdminDashboard.tsx**:
    - Add a `handleDelete` function that calls the `delete-merchant` Edge Function.
    - Add a `Trash2` button to the merchant table actions.
    - Implement a confirmation dialog before deleting a merchant.
    - Refresh the list after successful deletion.

## 3. Verification
- Validate the build and ensure no regressions in registration or login flows.
