export type Employee = {
  id: string;
  employeeNumber: string;
  firstName: string;
  lastName: string;
  middleName: string | null;
  workEmail: string | null;
  contactNumber: string | null;
  departmentId: string;
  positionId: string | null;
  isActive: boolean;
  createdAtUtc: string;
  hasProfilePicture: boolean;
  profilePictureUpdatedAtUtc: string | null;
  hasSignatureImage: boolean;
  signatureImageUpdatedAtUtc: string | null;
};
