// Swapping two registers: non-blocking versus blocking
module swap (
  input  wire       clk,
  input  wire       load,
  output reg  [3:0] p, q,   // non-blocking <=
  output reg  [3:0] r, s    // blocking =
);
  // non-blocking: every right-hand side uses the old
  // values, so the two really swap on each clock edge
  always @(posedge clk) begin
    if (load) begin
      p <= 4'd3;
      q <= 4'd5;
    end else begin
      p <= q;
      q <= p;
    end
  end

  // blocking: r changes at once, so the second line
  // reads the value the first line has just written
  always @(posedge clk) begin
    if (load) begin
      r = 4'd3;
      s = 4'd5;
    end else begin
      r = s;
      s = r;
    end
  end
endmodule
