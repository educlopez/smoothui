import { fireEvent, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { render } from "../../../test-utils/render";
import InteractiveImageSelector, { type ImageData } from "../index";

const images: ImageData[] = [
  { id: 1, src: "https://example.com/1.jpg" },
  { id: 2, src: "https://example.com/2.jpg" },
];

describe("InteractiveImageSelector", () => {
  it("renders without throwing", () => {
    const { container } = render(<InteractiveImageSelector images={images} />);
    expect(container).toBeInTheDocument();
  });

  it("renders all provided images", () => {
    const { getAllByRole } = render(
      <InteractiveImageSelector images={images} />,
    );
    expect(getAllByRole("img")).toHaveLength(2);
  });

  it("enters selection mode when Select is clicked", () => {
    const { getByRole, getByText } = render(
      <InteractiveImageSelector images={images} />,
    );

    fireEvent.click(getByRole("button", { name: "Select images" }));

    expect(getByText("0 selected")).toBeInTheDocument();
    expect(
      getByRole("button", { name: "Cancel selection" }),
    ).toBeInTheDocument();
  });

  it("selects an image and reports the count uncontrolled", () => {
    const { getByRole, getByText } = render(
      <InteractiveImageSelector images={images} />,
    );

    fireEvent.click(getByRole("button", { name: "Select images" }));
    fireEvent.click(getByRole("button", { name: "Gallery item 1" }));

    expect(getByText("1 selected")).toBeInTheDocument();
  });

  it("calls onChange with the newly selected ids when controlled", () => {
    const onChange = vi.fn();
    const { getByRole } = render(
      <InteractiveImageSelector
        images={images}
        onChange={onChange}
        selectable
        selectedImages={[]}
      />,
    );

    fireEvent.click(getByRole("button", { name: "Gallery item 2" }));

    expect(onChange).toHaveBeenCalledWith([2]);
  });

  it("does not select images when not in selecting mode", () => {
    const onChange = vi.fn();
    const { getAllByRole } = render(
      <InteractiveImageSelector images={images} onChange={onChange} />,
    );

    fireEvent.click(getAllByRole("img")[0]);

    expect(onChange).not.toHaveBeenCalled();
  });

  it("calls onShare with selected image ids", () => {
    const onShare = vi.fn();
    const { getByRole } = render(
      <InteractiveImageSelector images={images} onShare={onShare} selectable />,
    );

    fireEvent.click(getByRole("button", { name: "Gallery item 1" }));
    fireEvent.click(getByRole("button", { name: "Share selected images" }));

    expect(onShare).toHaveBeenCalledWith([1]);
  });

  it("calls onDelete and removes the selected image", async () => {
    const onDelete = vi.fn();
    const { getByRole, queryByRole } = render(
      <InteractiveImageSelector
        images={images}
        onDelete={onDelete}
        selectable
      />,
    );

    fireEvent.click(getByRole("button", { name: "Gallery item 1" }));
    fireEvent.click(getByRole("button", { name: "Remove selected images" }));

    expect(onDelete).toHaveBeenCalledWith([1]);
    await waitFor(() => {
      expect(queryByRole("button", { name: "Gallery item 1" })).toBeNull();
    });
  });

  it("cancels selection and clears selected images", async () => {
    const { getByRole, queryByText } = render(
      <InteractiveImageSelector images={images} selectable />,
    );

    const tile = getByRole("button", { name: "Gallery item 1" });
    fireEvent.click(tile);
    fireEvent.keyDown(tile, { key: "Escape" });

    await waitFor(() =>
      expect(queryByText("1 selected")).not.toBeInTheDocument(),
    );
    expect(getByRole("button", { name: "Select images" })).toHaveFocus();
  });

  it("offers restore only after an image is removed", async () => {
    const { getByRole, queryByRole } = render(
      <InteractiveImageSelector images={images} selectable />,
    );

    expect(queryByRole("button", { name: "Restore" })).toBeNull();
    fireEvent.click(getByRole("button", { name: "Gallery item 1" }));
    fireEvent.click(getByRole("button", { name: "Remove selected images" }));
    await waitFor(() => {
      expect(queryByRole("button", { name: "Gallery item 1" })).toBeNull();
    });
    fireEvent.click(getByRole("button", { name: "Restore" }));
    expect(getByRole("img", { name: "Gallery item 1" })).toBeInTheDocument();
    expect(getByRole("button", { name: "Select images" })).toHaveFocus();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<InteractiveImageSelector images={images} />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
