function FilterButtons({ filter, setFilter }) {
  return (
    <div className="filter-buttons">
      {["All", "Active", "Completed"].map((item) => (
        <button
          key={item}
          onClick={() => setFilter(item)}
          className={filter === item ? "active" : ""}
        >
          {item}
        </button>
      ))}
    </div>
  );
}

export default FilterButtons;
