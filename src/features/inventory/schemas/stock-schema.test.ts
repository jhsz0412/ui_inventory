import { describe, expect, it } from "vitest";

import {
  createAdjustStockSchema,
  createIssueStockSchema,
  createTransferStockSchema,
  receiveStockSchema,
} from "@/features/inventory/schemas/stock-schema";

const LOCATION_A = "11111111-1111-4111-8111-111111111111";
const LOCATION_B = "22222222-2222-4222-8222-222222222222";

describe("stock form schemas", () => {
  it("requires a storage location and reference number to receive", () => {
    expect(
      receiveStockSchema.safeParse({
        storageLocationId: LOCATION_A,
        quantity: 5,
        referenceNumber: "RR-2026-0001",
        remarks: "",
      }).success,
    ).toBe(true);

    expect(
      receiveStockSchema.safeParse({
        storageLocationId: "",
        quantity: 5,
        referenceNumber: "RR-2026-0001",
        remarks: "",
      }).success,
    ).toBe(false);

    expect(
      receiveStockSchema.safeParse({
        storageLocationId: LOCATION_A,
        quantity: 5,
        referenceNumber: "",
        remarks: "",
      }).success,
    ).toBe(false);

    expect(
      receiveStockSchema.safeParse({
        storageLocationId: LOCATION_A,
        quantity: 0,
        referenceNumber: "RR-2026-0001",
        remarks: "",
      }).success,
    ).toBe(false);
  });

  it("allows an optional issue reference but enforces the selected location quantity", () => {
    const schema = createIssueStockSchema(4);

    expect(
      schema.safeParse({
        storageLocationId: LOCATION_A,
        quantity: 4,
        referenceNumber: "",
        remarks: "",
      }).success,
    ).toBe(true);

    expect(
      schema.safeParse({
        storageLocationId: LOCATION_A,
        quantity: 5,
        referenceNumber: "",
        remarks: "",
      }).success,
    ).toBe(false);

    const dynamicSchema = createIssueStockSchema(() => 2);

    expect(
      dynamicSchema.safeParse({
        storageLocationId: LOCATION_A,
        quantity: 2,
        referenceNumber: "",
        remarks: "",
      }).success,
    ).toBe(true);

    expect(
      dynamicSchema.safeParse({
        storageLocationId: LOCATION_A,
        quantity: 3,
        referenceNumber: "",
        remarks: "",
      }).success,
    ).toBe(false);
  });

  it("requires remarks and a changed quantity to adjust", () => {
    const schema = createAdjustStockSchema(10);

    expect(
      schema.safeParse({
        storageLocationId: LOCATION_A,
        newQuantity: 12,
        remarks: "Physical count",
      }).success,
    ).toBe(true);

    expect(
      schema.safeParse({
        storageLocationId: LOCATION_A,
        newQuantity: 10,
        remarks: "Physical count",
      }).success,
    ).toBe(false);

    expect(
      schema.safeParse({
        storageLocationId: LOCATION_A,
        newQuantity: 12,
        remarks: "",
      }).success,
    ).toBe(false);

    expect(
      schema.safeParse({
        storageLocationId: LOCATION_A,
        newQuantity: -1,
        remarks: "Physical count",
      }).success,
    ).toBe(false);
  });

  it("requires different locations and a reference number to transfer", () => {
    const schema = createTransferStockSchema(5);

    expect(
      schema.safeParse({
        sourceStorageLocationId: LOCATION_A,
        destinationStorageLocationId: LOCATION_B,
        quantity: 5,
        referenceNumber: "TR-2026-0001",
        remarks: "",
      }).success,
    ).toBe(true);

    expect(
      schema.safeParse({
        sourceStorageLocationId: LOCATION_A,
        destinationStorageLocationId: LOCATION_A,
        quantity: 5,
        referenceNumber: "TR-2026-0001",
        remarks: "",
      }).success,
    ).toBe(false);

    expect(
      schema.safeParse({
        sourceStorageLocationId: LOCATION_A,
        destinationStorageLocationId: LOCATION_B,
        quantity: 5,
        referenceNumber: "",
        remarks: "",
      }).success,
    ).toBe(false);

    expect(
      schema.safeParse({
        sourceStorageLocationId: LOCATION_A,
        destinationStorageLocationId: LOCATION_B,
        quantity: 6,
        referenceNumber: "TR-2026-0001",
        remarks: "",
      }).success,
    ).toBe(false);
  });
});
