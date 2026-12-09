import {TanamPublishStatus} from "@tanam/domain-shared";
import {Timestamp} from "firebase-admin/firestore";
import {DocumentSnapshot} from "firebase-functions/v2/firestore";
import {TanamDocument} from "./TanamDocument";

function createSnapshot(id: string, data?: Record<string, unknown>): DocumentSnapshot {
  return {id, data: () => data} as unknown as DocumentSnapshot;
}

describe("TanamDocument", () => {
  const createdAt = Timestamp.fromMillis(1000);
  const updatedAt = Timestamp.fromMillis(2000);
  const publishedAt = Timestamp.fromMillis(3000);
  const articleData = {title: "Hello", content: "<p>World</p>", tags: ["a", "b"]};

  describe("fromFirestore", () => {
    it("should read the document type and the document data from their own fields", () => {
      const document = TanamDocument.fromFirestore(
        createSnapshot("doc-1", {documentType: "article", data: articleData, createdAt, updatedAt}),
      );

      expect(document.documentType).toBe("article");
      expect(document.data).toEqual(articleData);
    });

    it("should read the id, timestamps and revision", () => {
      const document = TanamDocument.fromFirestore(
        createSnapshot("doc-1", {documentType: "article", data: articleData, createdAt, updatedAt, revision: 7}),
      );

      expect(document.id).toBe("doc-1");
      expect(document.createdAt).toBe(createdAt);
      expect(document.updatedAt).toBe(updatedAt);
      expect(document.revision).toBe(7);
    });

    it("should be published when the document has a publish date", () => {
      const document = TanamDocument.fromFirestore(
        createSnapshot("doc-1", {documentType: "article", data: articleData, publishedAt}),
      );

      expect(document.publishedAt).toBe(publishedAt);
      expect(document.status).toBe(TanamPublishStatus.Published);
    });

    it("should be unpublished when the document has no publish date", () => {
      const document = TanamDocument.fromFirestore(
        createSnapshot("doc-1", {documentType: "article", data: articleData, publishedAt: null}),
      );

      expect(document.status).toBe(TanamPublishStatus.Unpublished);
    });

    it("should fall back to defaults for missing fields", () => {
      const document = TanamDocument.fromFirestore(createSnapshot("doc-1", {}));

      expect(document.documentType).toBe("unknown");
      expect(document.data).toEqual({});
      expect(document.revision).toBe(0);
      expect(document.status).toBe(TanamPublishStatus.Unpublished);
    });

    it("should throw when the snapshot has no data", () => {
      expect(() => TanamDocument.fromFirestore(createSnapshot("doc-1"))).toThrow("Document data is undefined");
    });
  });

  describe("toJson", () => {
    it("should serialize the document type and the document data back to their own fields", () => {
      const json = TanamDocument.fromFirestore(
        createSnapshot("doc-1", {documentType: "article", data: articleData, createdAt, revision: 7, publishedAt}),
      ).toJson();

      expect(json).toMatchObject({
        documentType: "article",
        data: articleData,
        revision: 7,
        status: TanamPublishStatus.Published,
        publishedAt,
        createdAt,
      });
    });
  });
});
