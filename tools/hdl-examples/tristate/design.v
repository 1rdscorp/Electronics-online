// Two drivers share one 4-bit bus. A driver that is
// switched off outputs z (high impedance).
module shared_bus (
  input  wire       en_a,
  input  wire       en_b,
  input  wire [3:0] a,
  input  wire [3:0] b,
  output wire [3:0] data,
  output wire       parity
);
  wire [3:0] bus_lines;
  assign bus_lines = en_a ? a : 4'bzzzz;   // driver A
  assign bus_lines = en_b ? b : 4'bzzzz;   // driver B
  assign data = bus_lines;
  // unknown bits spread: x ^ 1 is x
  assign parity = ^bus_lines;
endmodule
